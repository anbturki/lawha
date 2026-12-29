import { log } from "@clack/prompts";
import { readSavedSettings, settingsFromEnvironment } from "@/settings/load";
import { SETTING_INFO, SETTING_NAMES, isSettingName, parseSettings } from "@/settings/schema";
import { checkLogo, downloadBrowser, findKeyEnvironment } from "./checks";
import { UserError } from "./errors";
import { saveSettings } from "./folder";

type PlainOptions = { assignments: string[]; saveKeys: boolean; installBrowser: boolean };

function assigned(assignments: string[]): Record<string, string> {
  const pairs = assignments.map((assignment) => {
    const split = assignment.indexOf("=");
    const name = assignment.slice(0, Math.max(split, 0));
    if (!isSettingName(name)) throw new UserError(`--set needs name=value, with one of these names: ${SETTING_NAMES.join(", ")}`);
    const { env, secret } = SETTING_INFO[name];
    if (secret) throw new UserError(`${name} would stay in your shell history. Put it in ${env} and add --save-keys.`);
    return [name, assignment.slice(split + 1)];
  });
  return Object.fromEntries(pairs);
}

async function keysFromEnvironment() {
  const { quranFoundationClientId, quranFoundationClientSecret } = settingsFromEnvironment();
  if (quranFoundationClientId === undefined || quranFoundationClientSecret === undefined) {
    throw new UserError("--save-keys needs QF_CLIENT_ID and QF_CLIENT_SECRET in the environment.");
  }
  const quranFoundationEnvironment = await findKeyEnvironment({ id: quranFoundationClientId, secret: quranFoundationClientSecret });
  return { quranFoundationClientId, quranFoundationClientSecret, quranFoundationEnvironment };
}

/** The same setup for scripts and for terminals that cannot ask. */
export async function runPlainSetup({ assignments, saveKeys, installBrowser }: PlainOptions): Promise<void> {
  const chosen = parseSettings({ ...readSavedSettings(), ...assigned(assignments) }, "--set");
  const logoProblem = chosen.brandLogo === "" ? undefined : await checkLogo(chosen.brandLogo);
  if (logoProblem !== undefined) throw new UserError(logoProblem);
  const settings = saveKeys ? { ...chosen, ...(await keysFromEnvironment()) } : chosen;
  log.success(`Saved in ${await saveSettings(settings)}`);
  if (installBrowser) await downloadBrowser();
}
