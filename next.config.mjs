const AUDIO_HOSTS = ["https://verses.quran.foundation", "https://mirrors.quranicaudio.com"];

/** The packaging script reads the maps to list the licences of all bundled code, then removes them. */
const withSourceMaps = process.env.LAWHA_SOURCE_MAPS === "1";

/** Above the highest `maxUploadMb`, since Next cuts a longer body short without an error. */
const LONGEST_BODY = "60mb";

const isDevelopment = process.env.NODE_ENV === "development";

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `media-src ${AUDIO_HOSTS.join(" ")}`,
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** @type {import("next").NextConfig} */
const nextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  agentRules: false,
  poweredByHeader: false,
  productionBrowserSourceMaps: withSourceMaps,
  experimental: { serverSourceMaps: withSourceMaps, agentUpgrade: false, proxyClientMaxBodySize: LONGEST_BODY },
  allowedDevOrigins: ["127.0.0.1"],
  serverExternalPackages: ["playwright-core", "sharp", "pino"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
    ];
  },
};

export default nextConfig;
