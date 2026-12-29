import { fileURLToPath } from "node:url";
import { createMDX } from "fumadocs-mdx/next";

const withMDX = createMDX();

/** @type {import('next').NextConfig} */
const config = {
  output: "export",
  reactStrictMode: true,
  agentRules: false,
  images: { unoptimized: true },
  experimental: { agentUpgrade: false },
  // The panel on the home page and the table of settings come from the app's own source, one folder up.
  turbopack: { root: fileURLToPath(new URL("..", import.meta.url)) },
};

export default withMDX(config);
