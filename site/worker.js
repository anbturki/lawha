const SECURITY_HEADERS = {
  "strict-transport-security": "max-age=31536000",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
};

const WEB_APP_PATH = "/app";
const VISITS_ORIGIN = "https://e.aliturki.com";
const INLINE_SCRIPT = /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g;

async function hashOf(script) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(script));
  return `'sha256-${btoa(String.fromCharCode(...new Uint8Array(digest)))}'`;
}

/** A person's own photo is opened on this page, so it may only talk to this site and to the visit counter. */
async function contentPolicy(html) {
  const inline = [...html.matchAll(INLINE_SCRIPT)].map(([, script]) => script);
  const hashes = await Promise.all([...new Set(inline)].map(hashOf));
  return [
    "default-src 'self'",
    `script-src 'self' ${VISITS_ORIGIN} ${hashes.join(" ")}`,
    `connect-src 'self' ${VISITS_ORIGIN}`,
    // React and the recorder write styles into elements.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join("; ");
}

async function withContentPolicy(asset) {
  if (asset.status !== 200 || asset.body === null) return new Response(asset.body, asset);
  const html = await asset.text();
  const response = new Response(html, asset);
  response.headers.set("content-security-policy", await contentPolicy(html));
  return response;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.protocol === "http:") {
      url.protocol = "https:";
      return Response.redirect(url.href, 301);
    }
    const asset = await env.ASSETS.fetch(request);
    const response = url.pathname === WEB_APP_PATH ? await withContentPolicy(asset) : new Response(asset.body, asset);
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) response.headers.set(name, value);
    return response;
  },
};
