import { homedir } from "node:os";
import { isAbsolute, join } from "node:path";
import { confirm, intro, log, note, password, select, spinner, text } from "@clack/prompts";
import { RATIOS } from "@/domain/constants";
import { QURAN_FONTS, QURAN_FONT_FACES } from "@/domain/fonts";
import { RECITER_IDS, RECITER_NAMES } from "@/reciters/constants";
import { readSavedSettings } from "@/settings/load";
import { BRAND_NAME_MAX, hasAudioKeys, settingsSchema, type SettingName, type Settings } from "@/settings/schema";
import { FFMPEG_HELP, checkBrowser, checkFfmpeg, checkLogo, downloadBrowser, ffmpegInstaller, findKeyEnvironment } from "./checks";
import { UserError } from "./errors";
import { prepareHome, saveSettings } from "./folder";
import { answered } from "./prompts";
import { run } from "./run";

const KEYS_HELP = [
  "The recitations come from Quran Foundation. Its keys are free, and yours alone.",
  "",
  "1. Sign in at https://dev-console.quran.foundation/projects",
  "2. Make a project, then an app of type Backend",
  "3. Copy its client ID and client secret",
].join("\n");

function problemWith(name: SettingName) {
  return (value: string | undefined): string | undefined => {
    const parsed = settingsSchema.shape[name].safeParse(value ?? "");
    return parsed.success ? undefined : `It ${parsed.error.issues[0]?.message ?? "does not fit"}.`;
  };
}

/** A path typed by hand or dropped on the terminal. */
function fullPath(typed: string): string {
  const path = typed.trim().replace(/^['"]|['"]$/g, "").replaceAll("\\ ", " ");
  return path.startsWith("~/") ? join(homedir(), path.slice(2)) : path;
}

async function askBrowser(settings: Settings): Promise<void> {
  const wait = spinner();
  wait.start("Looking for a browser to draw with");
  const found = await checkBrowser(settings.browser);
  wait.stop(found.message);
  if (found.isFine) return;
  const wants = answered(await confirm({ message: "Download one for Lawha now? About 100 MB, kept in its own folder." }));
  if (!wants) {
    log.warn("Photos and videos stay off until there is a browser. Installing Google Chrome is enough.");
    return;
  }
  await downloadBrowser();
  const after = await checkBrowser("downloaded");
  if (!after.isFine) throw new UserError(after.message);
  log.success(after.message);
}

async function askFfmpeg(settings: Settings): Promise<void> {
  const found = await checkFfmpeg(settings.ffmpegFolder);
  if (found.isFine) {
    log.success(found.message);
    return;
  }
  log.warn(found.message);
  const installer = await ffmpegInstaller();
  if (installer === null) {
    log.info(FFMPEG_HELP);
    return;
  }
  const command = [installer.command, ...installer.args].join(" ");
  const wants = answered(await confirm({ message: `Run "${command}" now?` }));
  if (wants) await run(installer.command, installer.args);
  else log.info(`Later, run: ${command}`);
}

type KeySettings = Pick<Settings, "quranFoundationClientId" | "quranFoundationClientSecret" | "quranFoundationEnvironment">;

async function askNewKeys(): Promise<KeySettings | null> {
  note(KEYS_HELP, "Your own keys");
  for (;;) {
    const id = (answered(await text({ message: "Client ID", placeholder: "Leave empty to skip" })) ?? "").trim();
    if (id === "") return null;
    const secret = answered(await password({ message: "Client secret", validate: (value) => (value ? undefined : "Paste the secret.") })).trim();
    const wait = spinner();
    wait.start("Asking Quran Foundation");
    try {
      const environment = await findKeyEnvironment({ id, secret });
      wait.stop(environment === "prelive" ? "The keys work. They are prelive keys, which only cover surahs 1 and 2." : "The keys work.");
      return { quranFoundationClientId: id, quranFoundationClientSecret: secret, quranFoundationEnvironment: environment };
    } catch (error) {
      if (!(error instanceof UserError)) throw error;
      wait.error(error.message);
    }
  }
}

const KEY_CHOICES = ["keep", "replace", "remove"] as const;
const KEY_CHOICE_LABELS: Record<(typeof KEY_CHOICES)[number], string> = {
  keep: "Keep the saved keys",
  replace: "Enter new keys",
  remove: "Remove them, and turn video off",
};

const NO_KEYS: KeySettings = { quranFoundationClientId: "", quranFoundationClientSecret: "", quranFoundationEnvironment: "production" };

async function askKeys(settings: Settings): Promise<Settings> {
  if (hasAudioKeys(settings)) {
    const options = KEY_CHOICES.map((value) => ({ value, label: KEY_CHOICE_LABELS[value] }));
    const choice = answered(await select({ message: "Quran Foundation keys", options }));
    if (choice === "keep") return settings;
    if (choice === "remove") return { ...settings, ...NO_KEYS };
  } else {
    const wants = answered(await confirm({ message: "Add recitations and video? Photos and text work without this.", initialValue: false }));
    if (!wants) return settings;
  }
  return { ...settings, ...(await askNewKeys()) };
}

async function askText(name: SettingName, message: string, current: string, placeholder?: string): Promise<string> {
  const typed = answered(await text({ message, initialValue: current, placeholder, validate: problemWith(name) }));
  return (typed ?? "").trim();
}

async function askLogo(current: string): Promise<string> {
  for (;;) {
    const typed = answered(await text({ message: "A logo file for the top of each export", initialValue: current, placeholder: "Leave empty for none" }));
    const path = fullPath(typed ?? "");
    if (path === "") return "";
    const problem = isAbsolute(path) ? await checkLogo(path) : "Give the full path, starting from the root of the disk.";
    if (problem === undefined) return path;
    log.warn(problem);
  }
}

async function askNumber(name: "port" | "startPage" | "maxVerses" | "maxVideoSeconds", message: string, settings: Settings): Promise<number> {
  return Number(await askText(name, message, String(settings[name])));
}

async function askReciter(settings: Settings): Promise<Settings["reciter"]> {
  const options = RECITER_IDS.map((value) => ({ value, label: RECITER_NAMES[value].latin }));
  return answered(await select({ message: "The reciter to start with", options, initialValue: settings.reciter, maxItems: 8 }));
}

async function askMore(settings: Settings): Promise<Settings> {
  const shapes = RATIOS.map((value) => ({ value, label: value }));
  const shape = answered(await select({ message: "The shape to start with", options: shapes, initialValue: settings.shape }));
  const fonts = QURAN_FONTS.map((value) => ({ value, label: QURAN_FONT_FACES[value].label }));
  const font = answered(await select({ message: "The font of the verses", options: fonts, initialValue: settings.font }));
  const startPage = await askNumber("startPage", "The page of the Quran that opens first", settings);
  const port = await askNumber("port", "The port on this computer", settings);
  const maxVerses = await askNumber("maxVerses", "The most verses in one export", settings);
  const maxVideoSeconds = await askNumber("maxVideoSeconds", "The longest video, in seconds", settings);
  const backgroundsFolder = await askText("backgroundsFolder", "A folder for your background photos", settings.backgroundsFolder, "Leave empty for the Lawha folder");
  return { ...settings, shape, font, startPage, port, maxVerses, maxVideoSeconds, backgroundsFolder };
}

/** Asks everything first and saves once at the end, so stopping half way changes no setting. */
export async function runWizard(): Promise<void> {
  let settings = readSavedSettings();
  intro("Lawha setup");
  await prepareHome();
  await askBrowser(settings);
  settings = await askKeys(settings);
  if (hasAudioKeys(settings)) {
    await askFfmpeg(settings);
    settings = { ...settings, reciter: await askReciter(settings) };
  }
  const brandName = await askText("brandName", `Your name or page, shown on each export (up to ${BRAND_NAME_MAX} letters)`, settings.brandName, "Leave empty for none");
  settings = { ...settings, brandName, brandLogo: await askLogo(settings.brandLogo) };
  const wantsMore = answered(await confirm({ message: "Change the shape, font, port, limits or folders too?", initialValue: false }));
  if (wantsMore) settings = await askMore(settings);
  log.success(`Saved in ${await saveSettings(settings)}`);
}
