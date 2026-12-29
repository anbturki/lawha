import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import pino from "pino";
import { ZodError } from "zod";
import { createQuranFoundationReciterSource } from "@/reciters/quran-foundation";
import { qfEnv } from "@/server/env";
import { QfError, createQfClient } from "@/server/qf-client";
import { QF_ENVIRONMENTS, type QfEnvironment, type Settings } from "@/settings/schema";
import { UserError } from "./errors";
import { paths, prepareHome } from "./folder";
import { outputOf, run } from "./run";

type Result = { isFine: boolean; message: string };

/** A real start, since a browser can be installed and still not run. */
export async function checkBrowser(choice: Settings["browser"]): Promise<Result> {
  const { launchBrowser } = await import("@/server/browser");
  try {
    const { browser, found } = await launchBrowser(choice);
    const version = browser.version();
    await browser.close();
    return { isFine: true, message: `Browser: ${found} ${version}` };
  } catch (error) {
    return { isFine: false, message: error instanceof Error ? error.message : String(error) };
  }
}

export async function downloadBrowser(): Promise<void> {
  await prepareHome();
  const folder = dirname(createRequire(import.meta.url).resolve("playwright-core/package.json"));
  await run(process.execPath, [join(folder, "cli.js"), "install", "--only-shell", "chromium"], { PLAYWRIGHT_BROWSERS_PATH: paths().browsers });
}

const VIDEO_ENCODER = "libx264";

export async function checkFfmpeg(folder: string): Promise<Result> {
  const [encoders, probe] = await Promise.all([
    outputOf(join(folder, "ffmpeg"), ["-hide_banner", "-encoders"]),
    outputOf(join(folder, "ffprobe"), ["-version"]),
  ]);
  if (encoders === null || probe === null) return { isFine: false, message: "ffmpeg: not found. Video needs it, photos and text do not." };
  if (!encoders.includes(VIDEO_ENCODER)) return { isFine: false, message: `ffmpeg: this copy has no ${VIDEO_ENCODER}, which video needs. Install a full build.` };
  return { isFine: true, message: `ffmpeg: ${probe.split(" ")[2] ?? "found"}` };
}

type Installer = { command: string; args: string[] };

const INSTALLERS: Partial<Record<NodeJS.Platform, Installer>> = {
  darwin: { command: "brew", args: ["install", "ffmpeg"] },
  win32: { command: "winget", args: ["install", "--id", "Gyan.FFmpeg", "-e"] },
};

export async function ffmpegInstaller(): Promise<Installer | null> {
  const installer = INSTALLERS[process.platform];
  if (installer === undefined) return null;
  return (await outputOf(installer.command, ["--version"])) === null ? null : installer;
}

export const FFMPEG_HELP =
  process.platform === "linux"
    ? "Install it with your package manager, for example: sudo apt install ffmpeg"
    : "Get it from https://ffmpeg.org/download.html";

type Keys = { id: string; secret: string };

async function tryKeys(keys: Keys, environment: QfEnvironment): Promise<void> {
  const env = qfEnv({ quranFoundationClientId: keys.id, quranFoundationClientSecret: keys.secret, quranFoundationEnvironment: environment });
  const source = createQuranFoundationReciterSource(createQfClient({ env, fetch, logger: pino({ level: "silent" }) }));
  await source.getAudio("7", { surah: 1, from: 1, to: 1 });
}

/** Asks Quran Foundation for real. The keys do not say which kind they are, so both kinds are tried. */
export async function findKeyEnvironment(keys: Keys): Promise<QfEnvironment> {
  for (const environment of QF_ENVIRONMENTS) {
    try {
      await tryKeys(keys, environment);
      return environment;
    } catch (error) {
      if (error instanceof ZodError) throw new UserError("Quran Foundation answered in a form Lawha does not know.");
      const isRefused = error instanceof QfError && error.isWrongKey;
      if (!isRefused) throw new UserError("Quran Foundation could not be reached. Check your connection and try again.");
    }
  }
  throw new UserError("Quran Foundation did not accept these keys. Copy both again from its Developer Console.");
}

export async function checkLogo(path: string): Promise<string | undefined> {
  const { toStoredPicture } = await import("@/backgrounds/picture");
  let bytes: Buffer;
  try {
    bytes = await readFile(path);
  } catch {
    return `There is no file to read at ${path}.`;
  }
  try {
    await toStoredPicture(bytes, { width: 800, height: 240 });
    return undefined;
  } catch {
    return "That file is not a PNG, JPEG or WebP picture.";
  }
}
