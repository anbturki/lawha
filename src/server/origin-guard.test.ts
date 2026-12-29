import { describe, expect, test } from "bun:test";
import { isLocalHost, isTrustedRequest } from "./origin-guard";

const PORT = 3580;
const HOST = `127.0.0.1:${PORT}`;

function isTrustedPost(headers: Record<string, string>): boolean {
  const request = new Request(`http://${HOST}/api/export`, { method: "POST", headers: { host: HOST, ...headers } });
  return isTrustedRequest(request, PORT);
}

describe("isLocalHost", () => {
  test("accepts this computer's names on the exact port", () => {
    expect(isLocalHost("127.0.0.1:3580", PORT)).toBe(true);
    expect(isLocalHost("localhost:3580", PORT)).toBe(true);
    expect(isLocalHost("[::1]:3580", PORT)).toBe(true);
  });

  test("rejects other hosts, other ports and garbage", () => {
    expect(isLocalHost("example.com:3580", PORT)).toBe(false);
    expect(isLocalHost("127.0.0.1.evil.example:3580", PORT)).toBe(false);
    expect(isLocalHost("127.0.0.1:3000", PORT)).toBe(false);
    expect(isLocalHost(null, PORT)).toBe(false);
  });
});

describe("isTrustedRequest", () => {
  test("accepts a request with no Origin header", () => {
    expect(isTrustedPost({})).toBe(true);
  });

  test("accepts only its own origin", () => {
    expect(isTrustedPost({ origin: `http://${HOST}` })).toBe(true);
    expect(isTrustedPost({ origin: "http://127.0.0.1:3000" })).toBe(false);
    expect(isTrustedPost({ origin: "http://localhost:3000" })).toBe(false);
  });

  test("rejects a foreign origin or host", () => {
    expect(isTrustedPost({ origin: "https://evil.example" })).toBe(false);
    expect(isTrustedPost({ host: "evil.example:3580", origin: "http://evil.example:3580" })).toBe(false);
  });

  test("rejects a fetch from another site or another local port even without an Origin", () => {
    expect(isTrustedPost({ "sec-fetch-site": "cross-site" })).toBe(false);
    expect(isTrustedPost({ "sec-fetch-site": "same-site" })).toBe(false);
  });

  test("rejects an unparseable origin", () => {
    expect(isTrustedPost({ origin: "not a url" })).toBe(false);
  });
});
