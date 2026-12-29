import { z } from "zod";
import type { QfEnv } from "./env";
import type { Logger } from "./logger";

const TOKEN_EXPIRY_MARGIN_MS = 60_000;
const REQUEST_TIMEOUT_MS = 15_000;
const MAX_RETRIES = 4;
const BACKOFF_BASE_MS = 500;
const HTTP_BAD_REQUEST = 400;
const HTTP_UNAUTHORIZED = 401;
const HTTP_TOO_MANY_REQUESTS = 429;
const HTTP_SERVER_ERROR_FLOOR = 500;

const INVALID_SCOPE = "invalid_scope";

/** New keys hold separate read permissions, older keys one broad "content" permission. */
const SCOPES = ["content.quran.read content.audio.read", "content"] as const;

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export type QfClientDeps = {
  env: QfEnv;
  fetch: FetchLike;
  logger: Logger;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
};

export type QfClient = {
  get(path: string): Promise<unknown>;
};

export class QfError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "QfError";
    this.status = status;
  }

  get isWrongKey(): boolean {
    return this.status === HTTP_UNAUTHORIZED;
  }
}

type CachedToken = { value: string; expiresAt: number };

const tokenResponseSchema = z.object({ access_token: z.string().min(1), expires_in: z.number().positive() });

const tokenErrorSchema = z.object({ error: z.string() });

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryable(status: number): boolean {
  return status === HTTP_TOO_MANY_REQUESTS || status >= HTTP_SERVER_ERROR_FLOOR;
}

function backoffDelay(attempt: number): number {
  return BACKOFF_BASE_MS * 2 ** attempt + Math.random() * BACKOFF_BASE_MS;
}

export function createQfClient(deps: QfClientDeps): QfClient {
  const { env, logger } = deps;
  const now = deps.now ?? Date.now;
  const sleep = deps.sleep ?? defaultSleep;
  let cached: CachedToken | null = null;
  let pending: Promise<CachedToken> | null = null;

  async function askForToken(scope: string): Promise<Response> {
    const basic = Buffer.from(`${env.clientId}:${env.clientSecret}`).toString("base64");
    return deps.fetch(env.tokenUrl, {
      method: "POST",
      headers: { authorization: `Basic ${basic}`, "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "client_credentials", scope }).toString(),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  }

  async function lacksScope(response: Response): Promise<boolean> {
    if (response.status !== HTTP_BAD_REQUEST) return false;
    return tokenErrorSchema.safeParse(await response.json()).data?.error === INVALID_SCOPE;
  }

  async function requestToken(): Promise<CachedToken> {
    let response = await askForToken(SCOPES[0]);
    if (await lacksScope(response)) response = await askForToken(SCOPES[1]);
    if (!response.ok) throw new QfError("Token request failed", response.status);
    const body = tokenResponseSchema.parse(await response.json());
    logger.debug({ expiresIn: body.expires_in }, "qf token issued");
    return { value: body.access_token, expiresAt: now() + body.expires_in * 1000 - TOKEN_EXPIRY_MARGIN_MS };
  }

  async function currentToken(): Promise<string> {
    if (cached !== null && now() < cached.expiresAt) return cached.value;
    pending ??= requestToken().finally(() => {
      pending = null;
    });
    cached = await pending;
    return cached.value;
  }

  async function send(path: string, token: string): Promise<Response | null> {
    try {
      return await deps.fetch(`${env.apiBase}${path}`, {
        headers: { "x-auth-token": token, "x-client-id": env.clientId },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (error) {
      logger.warn({ path, err: error }, "qf request failed to connect");
      return null;
    }
  }

  async function get(path: string): Promise<unknown> {
    let refreshed = false;
    for (let attempt = 0; ; attempt++) {
      const token = await currentToken();
      const response = await send(path, token);
      const canRetry = attempt < MAX_RETRIES;
      if (response === null) {
        if (!canRetry) throw new QfError(`Quran Foundation request failed: ${path}`, 0);
        await sleep(backoffDelay(attempt));
        continue;
      }
      if (response.ok) return response.json();
      if (response.status === HTTP_UNAUTHORIZED && !refreshed) {
        cached = null;
        refreshed = true;
        continue;
      }
      if (isRetryable(response.status) && canRetry) {
        logger.warn({ path, status: response.status, attempt }, "qf request retrying");
        await sleep(backoffDelay(attempt));
        continue;
      }
      throw new QfError(`Quran Foundation request failed: ${path}`, response.status);
    }
  }

  return { get };
}
