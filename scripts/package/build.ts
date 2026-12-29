import { readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { $ } from "bun";
import { thirdPartyNotices } from "./notices";

const BUILD = ".next";
const COMMAND = "dist";
const NOT_SHIPPED = ["cache", "trace", "trace-build", "types", "diagnostics", "dev"];
const TEXT_FILE = /\.(?:js|json|html|css|rsc|body|meta|txt|mjs)$/;
const MAP_LINK = /\n?\/\/# sourceMappingURL=\S+\s*$/;
const SECRETS = ["QF_CLIENT_ID", "QF_CLIENT_SECRET"];

async function filesIn(folder: string): Promise<string[]> {
  const entries = await readdir(folder, { recursive: true, withFileTypes: true });
  return entries.filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name));
}

/** Next writes the folder it was built in into a few files. Nobody else needs to know it. */
async function clean(): Promise<void> {
  for (const name of NOT_SHIPPED) await rm(join(BUILD, name), { recursive: true, force: true });
  const here = resolve(".");
  for (const file of await filesIn(BUILD)) {
    if (file.endsWith(".map") || file.endsWith(".nft.json")) {
      await rm(file);
    } else if (TEXT_FILE.test(file)) {
      const text = await readFile(file, "utf8");
      const cleaned = text.replace(MAP_LINK, "\n").replaceAll(here, ".").replaceAll(encodeURIComponent(here), ".");
      if (cleaned !== text) await writeFile(file, cleaned);
    }
  }
}

async function refuseLeaks(): Promise<void> {
  const home = process.env.HOME ?? resolve(".");
  const hidden = [home, encodeURIComponent(home), ...SECRETS.flatMap((name) => process.env[name] ?? [])];
  for (const file of [...(await filesIn(BUILD)), ...(await filesIn(COMMAND))]) {
    const bytes = await readFile(file);
    if (hidden.some((value) => bytes.includes(value))) throw new Error(`${file} holds a private path or key.`);
  }
}

await rm(BUILD, { recursive: true, force: true });
await rm(COMMAND, { recursive: true, force: true });
await $`next build --webpack`.env({ ...process.env, LAWHA_SOURCE_MAPS: "1", NEXT_TELEMETRY_DISABLED: "1" });
await writeFile("THIRD_PARTY.txt", await thirdPartyNotices(BUILD));
await clean();

const result = await Bun.build({
  entrypoints: ["cli/main.ts"],
  outdir: COMMAND,
  naming: { entry: "cli.js", chunk: "[name]-[hash].js" },
  target: "node",
  packages: "external",
  splitting: true,
  banner: "#!/usr/bin/env node",
});
if (!result.success) throw new AggregateError(result.logs, "The command line did not build.");
await refuseLeaks();
