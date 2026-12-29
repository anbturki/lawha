const LOCAL_NAMES = ["127.0.0.1", "localhost", "[::1]"];
const SAME_ORIGIN_FETCH = ["same-origin", "none"];
const API_PREFIX = "/api/";

export const REFUSED = "Lawha only answers its own pages on this computer.";

/** Exact names, so a website cannot point its own domain at this computer and be answered. */
export function isLocalHost(host: string | null, port: number): boolean {
  return LOCAL_NAMES.some((name) => host === `${name}:${port}`);
}

/**
 * Other pages in the same browser can send requests here, and so can other apps on other local ports.
 * Only pages of Lawha itself are answered. Tools without a browser send neither header.
 */
export function isTrustedRequest(request: Pick<Request, "url" | "headers">, port: number): boolean {
  const host = request.headers.get("host");
  if (!isLocalHost(host, port)) return false;
  const origin = request.headers.get("origin");
  if (origin !== null && origin !== `http://${host}`) return false;
  const site = request.headers.get("sec-fetch-site");
  const isApi = new URL(request.url).pathname.startsWith(API_PREFIX);
  return !isApi || site === null || SAME_ORIGIN_FETCH.includes(site);
}
