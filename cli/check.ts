import { join } from "node:path";
import { log } from "@clack/prompts";
import { createFileQuranStore } from "@/quran/file-store";
import { loadSettings } from "@/settings/load";
import { hasAudioKeys } from "@/settings/schema";
import { FFMPEG_HELP, checkBrowser, checkFfmpeg, findKeyEnvironment } from "./checks";
import { UserError } from "./errors";
import { packageFolder } from "./package";

async function checkKeys(id: string, secret: string): Promise<boolean> {
  try {
    await findKeyEnvironment({ id, secret });
    log.success("Quran Foundation keys: they work");
    return true;
  } catch (error) {
    if (!(error instanceof UserError)) throw error;
    log.error(error.message);
    return false;
  }
}

/** True when everything that is switched on also works. */
export async function runCheck(): Promise<boolean> {
  const settings = loadSettings();
  await createFileQuranStore(join(packageFolder, "data", "tanzil")).listSurahs();
  log.success("Quran text: complete and unchanged");

  const browser = await checkBrowser(settings.browser);
  if (browser.isFine) log.success(browser.message);
  else log.error(browser.message);

  if (!hasAudioKeys(settings)) {
    log.info("Video: off, since there are no Quran Foundation keys. Photos and text work.");
    return browser.isFine;
  }
  const ffmpeg = await checkFfmpeg(settings.ffmpegFolder);
  if (ffmpeg.isFine) log.success(ffmpeg.message);
  else log.error(`${ffmpeg.message}\n${FFMPEG_HELP}`);
  const areKeysFine = await checkKeys(settings.quranFoundationClientId, settings.quranFoundationClientSecret);
  return browser.isFine && ffmpeg.isFine && areKeysFine;
}
