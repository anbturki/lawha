import { AUDIO_HOSTNAMES } from "@/reciters/constants";

const HTTPS_PROTOCOL = "https:";
const DEFAULT_HTTPS_PORT = "";
const AUDIO_CONTENT_TYPE_PREFIX = "audio/";

export class AudioFetchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AudioFetchError";
  }
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

type FetchAudioOptions = { fetch: FetchLike; maxBytes: number; timeoutMs: number };

function isAllowedHostname(hostname: string): boolean {
  return AUDIO_HOSTNAMES.some((allowed) => allowed === hostname);
}

export function assertAllowedAudioUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new AudioFetchError("The audio address is not a valid URL");
  }
  const hasUserInfo = url.username !== "" || url.password !== "";
  const isAllowed =
    url.protocol === HTTPS_PROTOCOL && url.port === DEFAULT_HTTPS_PORT && !hasUserInfo && isAllowedHostname(url.hostname);
  if (!isAllowed) throw new AudioFetchError("The audio address is not on an allowed host");
  return url;
}

async function readCapped(response: Response, maxBytes: number): Promise<Uint8Array> {
  const reader = response.body?.getReader();
  if (reader === undefined) throw new AudioFetchError("The audio response has no body");
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new AudioFetchError("The audio file is larger than the allowed size");
    }
    chunks.push(value);
  }
  if (total === 0) throw new AudioFetchError("The audio file is empty");
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

export async function fetchAudio(rawUrl: string, options: FetchAudioOptions): Promise<Uint8Array> {
  const url = assertAllowedAudioUrl(rawUrl);
  const response = await options.fetch(url.toString(), { redirect: "error", signal: AbortSignal.timeout(options.timeoutMs) });
  if (!response.ok) throw new AudioFetchError(`The audio host answered ${response.status}`);
  if (!(response.headers.get("content-type") ?? "").startsWith(AUDIO_CONTENT_TYPE_PREFIX)) {
    throw new AudioFetchError("The audio host did not send audio");
  }
  const declared = Number(response.headers.get("content-length") ?? 0);
  if (declared > options.maxBytes) throw new AudioFetchError("The audio file is larger than the allowed size");
  return readCapped(response, options.maxBytes);
}
