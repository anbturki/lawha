import { describe, expect, test } from "bun:test";
import { AudioFetchError, assertAllowedAudioUrl, fetchAudio } from "./audio-fetch";

const OK_URL = "https://verses.quran.foundation/first/018019.mp3";
const MIRROR_URL = "https://mirrors.quranicaudio.com/second/018019.mp3";
const BYTES = new Uint8Array([1, 2, 3, 4]);

function audioResponse(init: { body?: Uint8Array; type?: string; length?: string | null; status?: number } = {}): Response {
  const headers = new Headers({ "content-type": init.type ?? "audio/mpeg" });
  if (init.length !== null) headers.set("content-length", init.length ?? String((init.body ?? BYTES).byteLength));
  return new Response(Buffer.from(init.body ?? BYTES), { status: init.status ?? 200, headers });
}

describe("assertAllowedAudioUrl", () => {
  test("accepts the two audio hosts over https", () => {
    expect(assertAllowedAudioUrl(OK_URL).hostname).toBe("verses.quran.foundation");
    expect(assertAllowedAudioUrl(MIRROR_URL).hostname).toBe("mirrors.quranicaudio.com");
  });

  test.each([
    ["http scheme", "http://verses.quran.foundation/a.mp3"],
    ["other host", "https://evil.example/a.mp3"],
    ["lookalike host", "https://verses.quran.foundation.evil.example/a.mp3"],
    ["user info", "https://user:pw@verses.quran.foundation/a.mp3"],
    ["odd port", "https://verses.quran.foundation:8443/a.mp3"],
    ["ip literal", "https://127.0.0.1/a.mp3"],
    ["localhost", "https://localhost/a.mp3"],
    ["file scheme", "file:///etc/passwd"],
    ["not a url", "not a url"],
  ])("rejects %s", (_name, url) => {
    expect(() => assertAllowedAudioUrl(url)).toThrow(AudioFetchError);
  });
});

describe("fetchAudio", () => {
  const options = { maxBytes: 1024, timeoutMs: 5000 };

  test("returns the bytes of an allowed audio response", async () => {
    const bytes = await fetchAudio(OK_URL, { ...options, fetch: async () => audioResponse() });
    expect(Array.from(bytes)).toEqual([1, 2, 3, 4]);
  });

  test("asks fetch to refuse redirects", async () => {
    let seen: RequestInit | undefined;
    await fetchAudio(OK_URL, {
      ...options,
      fetch: async (_input, init) => {
        seen = init;
        return audioResponse();
      },
    });
    expect(seen?.redirect).toBe("error");
  });

  test("rejects a disallowed url without calling fetch", async () => {
    let called = false;
    await expect(
      fetchAudio("https://evil.example/a.mp3", {
        ...options,
        fetch: async () => {
          called = true;
          return audioResponse();
        },
      }),
    ).rejects.toThrow(AudioFetchError);
    expect(called).toBe(false);
  });

  test("rejects a failed status", async () => {
    await expect(fetchAudio(OK_URL, { ...options, fetch: async () => audioResponse({ status: 404 }) })).rejects.toThrow(AudioFetchError);
  });

  test("rejects a response that is not audio", async () => {
    await expect(fetchAudio(OK_URL, { ...options, fetch: async () => audioResponse({ type: "text/html" }) })).rejects.toThrow(AudioFetchError);
  });

  test("rejects a declared size over the cap before reading", async () => {
    await expect(fetchAudio(OK_URL, { ...options, fetch: async () => audioResponse({ length: "999999" }) })).rejects.toThrow(AudioFetchError);
  });

  test("rejects a body that grows past the cap even when no length is declared", async () => {
    const big = new Uint8Array(2048);
    await expect(fetchAudio(OK_URL, { ...options, fetch: async () => audioResponse({ body: big, length: null }) })).rejects.toThrow(AudioFetchError);
  });

  test("rejects an empty body", async () => {
    await expect(fetchAudio(OK_URL, { ...options, fetch: async () => audioResponse({ body: new Uint8Array(0) }) })).rejects.toThrow(AudioFetchError);
  });
});
