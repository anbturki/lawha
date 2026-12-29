import type { IncomingMessage } from "node:http";
import { isTrustedRequest } from "@/server/origin-guard";

/** Next skips its own proxy for a request that carries the build's preview id, and that id is in the published package. */
const NEXT_REVALIDATE_HEADERS = ["x-prerender-revalidate", "x-prerender-revalidate-if-generated"];

export function isAllowed(incoming: IncomingMessage, origin: string, port: number): boolean {
  for (const name of NEXT_REVALIDATE_HEADERS) delete incoming.headers[name];
  try {
    const headers = new Headers();
    for (const name of ["host", "origin", "sec-fetch-site"] as const) {
      const value = incoming.headers[name];
      if (typeof value === "string") headers.set(name, value);
    }
    return isTrustedRequest({ url: new URL(incoming.url ?? "/", origin).href, headers }, port);
  } catch {
    return false;
  }
}
