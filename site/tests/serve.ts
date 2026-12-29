/// <reference types="bun" />

import { join } from "node:path";
import worker from "../worker.js";

const OUT = join(import.meta.dir, "..", "out");
const PAGE = /\/[^/.]*$/;

/** Answers with the built files the way the published site does, so its headers are tested too. */
async function fetchAsset(request: Request): Promise<Response> {
  const { pathname } = new URL(request.url);
  const path = pathname === "/" ? "/index.html" : pathname.replace(PAGE, (page) => `${page}.html`);
  const file = Bun.file(join(OUT, path));
  if (await file.exists()) return new Response(file, { headers: { "content-type": file.type } });
  return new Response(Bun.file(join(OUT, "404.html")), { status: 404 });
}

export function serveSite(port: number) {
  return Bun.serve({
    port,
    hostname: "127.0.0.1",
    fetch(request) {
      const url = new URL(request.url);
      url.protocol = "https:";
      return worker.fetch(new Request(url, request), { ASSETS: { fetch: fetchAsset } });
    },
  });
}
