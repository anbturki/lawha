import { isAbsolute } from "node:path";
import { z } from "zod";
import { DEFAULT_MAX_VERSES, RATIOS } from "../domain/constants";
import { DEFAULT_QURAN_FONT, QURAN_FONTS } from "../domain/fonts";
import { PAGE_COUNT } from "../quran/tanzil";
import { DEFAULT_RECITER_ID, RECITER_IDS } from "../reciters/constants";

export const BROWSERS = ["auto", "downloaded", "chrome", "msedge"] as const;
export type BrowserChoice = (typeof BROWSERS)[number];

export const QF_ENVIRONMENTS = ["production", "prelive"] as const;
export type QfEnvironment = (typeof QF_ENVIRONMENTS)[number];

export const LOG_LEVELS = ["error", "warn", "info", "debug", "silent"] as const;

export const BRAND_NAME_MAX = 40;

const NO_CONTROL_CHARACTERS = /^[^\p{Cc}]*$/u;

const folder = z.string().refine((value) => value === "" || isAbsolute(value), "must be a full path, starting from the root of the disk");
const line = (max: number) => z.string().trim().max(max).regex(NO_CONTROL_CHARACTERS, "must be plain text on one line");
function wholeNumber(min: number, max: number) {
  const rule = `must be a whole number from ${min} to ${max}`;
  return z.coerce.number({ error: rule }).int(rule).min(min, rule).max(max, rule);
}

export const settingsSchema = z.strictObject({
  port: wholeNumber(1024, 65535).default(3580),
  startPage: wholeNumber(1, PAGE_COUNT).default(1),
  shape: z.enum(RATIOS).default("9:16"),
  font: z.enum(QURAN_FONTS).default(DEFAULT_QURAN_FONT),
  reciter: z.enum(RECITER_IDS).default(DEFAULT_RECITER_ID),
  brandName: line(BRAND_NAME_MAX).default(""),
  brandLogo: folder.default(""),
  backgroundsFolder: folder.default(""),
  maxVerses: wholeNumber(1, 50).default(DEFAULT_MAX_VERSES),
  maxVideoSeconds: wholeNumber(10, 600).default(180),
  maxUploadMb: wholeNumber(1, 50).default(15),
  browser: z.enum(BROWSERS).default("auto"),
  ffmpegFolder: folder.default(""),
  logLevel: z.enum(LOG_LEVELS).default("warn"),
  quranFoundationEnvironment: z.enum(QF_ENVIRONMENTS).default("production"),
  quranFoundationClientId: line(200).default(""),
  quranFoundationClientSecret: line(500).default(""),
});

export type Settings = z.infer<typeof settingsSchema>;
export type SettingName = keyof Settings;

export type SettingInfo = { env: string; about: string; secret?: true };

export const SETTING_INFO: Record<SettingName, SettingInfo> = {
  port: { env: "LAWHA_PORT", about: "The port on this computer." },
  startPage: { env: "LAWHA_START_PAGE", about: "The page of the Quran that opens first." },
  shape: { env: "LAWHA_SHAPE", about: "The shape the editor starts with." },
  font: { env: "LAWHA_FONT", about: "The font of the verses." },
  reciter: { env: "LAWHA_RECITER", about: "The reciter the editor starts with, by number." },
  brandName: { env: "LAWHA_BRAND_NAME", about: "A name shown at the top of each export. Empty shows none." },
  brandLogo: { env: "LAWHA_BRAND_LOGO", about: "Full path of a PNG, JPEG or WebP logo shown at the top of each export. Empty shows none." },
  backgroundsFolder: { env: "LAWHA_BACKGROUNDS_FOLDER", about: "Where your own background photos are kept. Empty uses `backgrounds` in the Lawha folder." },
  maxVerses: { env: "LAWHA_MAX_VERSES", about: "The most verses in one export." },
  maxVideoSeconds: { env: "LAWHA_MAX_VIDEO_SECONDS", about: "The longest video, in seconds." },
  maxUploadMb: { env: "LAWHA_MAX_UPLOAD_MB", about: "The largest background photo, in megabytes." },
  browser: { env: "LAWHA_BROWSER", about: "The browser that draws the exports: your own Chrome or Edge, or the copy that `lawha setup` can download. `auto` takes the first one it finds." },
  ffmpegFolder: { env: "LAWHA_FFMPEG_FOLDER", about: "The folder that holds `ffmpeg` and `ffprobe`. Empty finds them on your PATH." },
  logLevel: { env: "LAWHA_LOG_LEVEL", about: "How much is written in the terminal." },
  quranFoundationEnvironment: { env: "QF_ENV", about: "Which kind of Quran Foundation keys you have. Setup finds this out by itself. Prelive keys only cover surahs 1 and 2." },
  quranFoundationClientId: { env: "QF_CLIENT_ID", about: "Your Quran Foundation client ID. Needed for video and reciters." },
  quranFoundationClientSecret: { env: "QF_CLIENT_SECRET", about: "Your Quran Foundation client secret.", secret: true },
};

export const SETTING_NAMES = Object.keys(SETTING_INFO) as SettingName[];

export function isSettingName(value: string): value is SettingName {
  return SETTING_NAMES.some((name) => name === value);
}

export class SettingsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SettingsError";
  }
}

/** Names the setting and the rule it broke, never the value, which can be a secret. */
export function parseSettings(input: unknown, source: string): Settings {
  const parsed = settingsSchema.safeParse(input);
  if (parsed.success) return parsed.data;
  const problems = parsed.error.issues.map((issue) => {
    const name = issue.path.join(".");
    return name === "" ? issue.message : `${name}: ${issue.message}`;
  });
  throw new SettingsError(`A setting in ${source} is wrong. ${problems.join("; ")}`);
}

export function hasAudioKeys(settings: Settings): boolean {
  return settings.quranFoundationClientId !== "" && settings.quranFoundationClientSecret !== "";
}
