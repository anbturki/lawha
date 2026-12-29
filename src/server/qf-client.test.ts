import { describe, expect, test } from "bun:test";
import pino from "pino";
import type { QfEnv } from "./env";
import { QfError, createQfClient } from "./qf-client";

const silent = pino({ level: "silent" });

const env: QfEnv = {
  clientId: "client-id",
  clientSecret: "client-secret",
  tokenUrl: "https://auth.test/token",
  apiBase: "https://api.test/v4",
};

const ONE_HOUR_SECONDS = 3600;
const NETWORK_FAILURE = 0;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

function createFakeFetch(apiStatuses: number[]) {
  let tokenCalls = 0;
  let apiCalls = 0;
  const seenTokens: string[] = [];

  const fetchFake = async (input: string, init?: RequestInit): Promise<Response> => {
    if (input === env.tokenUrl) {
      tokenCalls += 1;
      return jsonResponse({ access_token: `token-${tokenCalls}`, expires_in: ONE_HOUR_SECONDS });
    }
    const headers = new Headers(init?.headers);
    seenTokens.push(headers.get("x-auth-token") ?? "");
    const status = apiStatuses[apiCalls] ?? 200;
    apiCalls += 1;
    if (status === NETWORK_FAILURE) throw new TypeError("network down");
    return jsonResponse({ ok: status === 200 }, status);
  };

  return { fetchFake, tokenCalls: () => tokenCalls, apiCalls: () => apiCalls, seenTokens };
}

function setup(apiStatuses: number[] = []) {
  const fake = createFakeFetch(apiStatuses);
  let clock = 0;
  const sleeps: number[] = [];
  const client = createQfClient({
    env,
    fetch: fake.fetchFake,
    logger: silent,
    now: () => clock,
    sleep: async (ms) => {
      sleeps.push(ms);
    },
  });
  return { client, fake, sleeps, advance: (ms: number) => (clock += ms) };
}

describe("createQfClient", () => {
  test("reuses one token for two calls", async () => {
    const { client, fake } = setup();
    await client.get("/chapters");
    await client.get("/chapters/18");
    expect(fake.tokenCalls()).toBe(1);
    expect(fake.apiCalls()).toBe(2);
  });

  test("sends the client id and token on every call", async () => {
    const { client, fake } = setup();
    await client.get("/chapters");
    expect(fake.seenTokens).toEqual(["token-1"]);
  });

  test("refreshes the token after it expires", async () => {
    const { client, fake, advance } = setup();
    await client.get("/chapters");
    advance(ONE_HOUR_SECONDS * 1000);
    await client.get("/chapters");
    expect(fake.tokenCalls()).toBe(2);
    expect(fake.seenTokens).toEqual(["token-1", "token-2"]);
  });

  test("retries a 429 once then succeeds", async () => {
    const { client, fake, sleeps } = setup([429, 200]);
    const body = await client.get("/chapters");
    expect(body).toEqual({ ok: true });
    expect(fake.apiCalls()).toBe(2);
    expect(sleeps).toHaveLength(1);
  });

  test("gives up after bounded retries on repeated 500s", async () => {
    const { client, fake } = setup([500, 500, 500, 500, 500, 500]);
    await expect(client.get("/chapters")).rejects.toBeInstanceOf(QfError);
    expect(fake.apiCalls()).toBe(5);
  });

  test("throws on a 401 after one token refresh", async () => {
    const { client, fake } = setup([401, 401]);
    await expect(client.get("/chapters")).rejects.toBeInstanceOf(QfError);
    expect(fake.tokenCalls()).toBe(2);
  });

  test("shares one token request between parallel calls", async () => {
    const { client, fake } = setup();
    await Promise.all([client.get("/a"), client.get("/b"), client.get("/c")]);
    expect(fake.tokenCalls()).toBe(1);
    expect(fake.apiCalls()).toBe(3);
  });

  test("retries a network failure", async () => {
    const { client, fake, sleeps } = setup([NETWORK_FAILURE, 200]);
    const body = await client.get("/chapters");
    expect(body).toEqual({ ok: true });
    expect(fake.apiCalls()).toBe(2);
    expect(sleeps).toHaveLength(1);
  });

  test("rejects a token response without an expiry", async () => {
    const client = createQfClient({
      env,
      fetch: async () => jsonResponse({ access_token: "token-only" }),
      logger: silent,
      sleep: async () => undefined,
    });
    await expect(client.get("/chapters")).rejects.toThrow();
  });

  test("asks older keys for the broad permission they hold", async () => {
    const scopes: (string | null)[] = [];
    const client = createQfClient({
      env,
      fetch: async (input, init) => {
        if (input !== env.tokenUrl) return jsonResponse({ ok: true });
        const scope = new URLSearchParams(String(init?.body)).get("scope");
        scopes.push(scope);
        if (scope !== "content") return jsonResponse({ error: "invalid_scope" }, 400);
        return jsonResponse({ access_token: "token", expires_in: ONE_HOUR_SECONDS });
      },
      logger: silent,
    });
    expect(await client.get("/chapters")).toEqual({ ok: true });
    expect(scopes).toHaveLength(2);
  });

  test("does not retry a 404", async () => {
    const { client, fake } = setup([404]);
    await expect(client.get("/nope")).rejects.toBeInstanceOf(QfError);
    expect(fake.apiCalls()).toBe(1);
  });
});
