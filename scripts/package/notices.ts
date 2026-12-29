import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";

const ROOT = "node_modules";
const PACKAGE_IN_PATH = /node_modules\/(?:@[^/]+\/)?[^/]+/g;
const LICENSE_FILE = /^(?:licen[cs]e|copying|notice|ofl)/i;
/** A library, our own code, code that the bundler writes, or a module left outside the bundle. */
const KNOWN_SOURCE = /node_modules|\/src\/|\/webpack\/|\/external |\/(?:\?[0-9a-f]+)?$/;
const RULE = `\n\n${"-".repeat(72)}\n\n`;

/** Styles, fonts and libraries whose own maps hide their name. */
const WITHOUT_MAPS = [
  "lucide-react",
  "tailwindcss",
  "tw-animate-css",
  "shadcn",
  "@fontsource-variable/geist",
  "@fontsource/amiri",
  "@fontsource/amiri-quran",
  "@fontsource/aref-ruqaa",
  "@fontsource/noto-naskh-arabic",
  "@fontsource/noto-sans-arabic",
  "@fontsource/scheherazade-new",
];

const manifestSchema = z.object({ name: z.string(), version: z.string(), license: z.string().optional() });
const mapSchema = z.object({ sources: z.array(z.string()) });

function packageFolder(source: string): string | null {
  const names = [...source.matchAll(PACKAGE_IN_PATH)];
  const last = names.at(-1);
  if (last === undefined) return null;
  const nested = source.slice(source.indexOf(ROOT), last.index + last[0].length);
  return [nested, last[0]].find((folder) => existsSync(join(folder, "package.json"))) ?? null;
}

async function noticeFor(folder: string): Promise<string> {
  const { name, version, license } = manifestSchema.parse(JSON.parse(await readFile(join(folder, "package.json"), "utf8")));
  const files = (await readdir(folder)).filter((file) => LICENSE_FILE.test(file));
  if (license === undefined || files.length === 0) throw new Error(`${name} has no licence text to include.`);
  const texts = await Promise.all(files.map((file) => readFile(join(folder, file), "utf8")));
  return [`${name} ${version} (${license})`, ...texts.map((text) => text.trim())].join("\n\n");
}

/** The licence of every library whose code or fonts ended up in the built pages. */
export async function thirdPartyNotices(build: string): Promise<string> {
  const maps = (await readdir(build, { recursive: true })).filter((file) => file.endsWith(".js.map"));
  const sources = await Promise.all(maps.map(async (file) => mapSchema.parse(JSON.parse(await readFile(join(build, file), "utf8"))).sources));
  const unknown = sources.flat().filter((source) => !KNOWN_SOURCE.test(source));
  if (unknown.length > 0) throw new Error(`Code of unknown origin was bundled: ${[...new Set(unknown)].slice(0, 20).join(", ")}`);
  const fromMaps = sources.flat().flatMap((source) => packageFolder(source) ?? []);
  if (fromMaps.length === 0) throw new Error(`No source maps in ${build}, so no licences were found.`);
  const folders = new Set([...fromMaps, ...WITHOUT_MAPS.map((name) => join(ROOT, name))]);
  const notices = await Promise.all([...folders].sort().map(noticeFor));
  return `${notices.join(RULE)}\n`;
}
