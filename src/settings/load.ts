import { readFileSync } from "node:fs";
import { homeFolder, homePaths } from "./home";
import { SETTING_INFO, SETTING_NAMES, SettingsError, parseSettings, type Settings } from "./schema";

type Environment = Record<string, string | undefined>;

function isMissing(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

function readObject(path: string): object {
  let text: string;
  try {
    text = readFileSync(path, "utf8");
  } catch (error) {
    if (isMissing(error)) return {};
    throw new SettingsError(`${path} cannot be read. Check that it belongs to you.`);
  }
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new SettingsError(`${path} is not valid JSON. Fix it, or delete it and run setup again.`);
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new SettingsError(`${path} must hold one JSON object.`);
  return value;
}

export function readSavedSettings(env: Environment = process.env): Settings {
  const path = homePaths(homeFolder(env)).settings;
  return parseSettings(readObject(path), path);
}

export function settingsFromEnvironment(env: Environment = process.env): Record<string, string> {
  const found = SETTING_NAMES.flatMap((name) => {
    const value = env[SETTING_INFO[name].env];
    return value === undefined || value === "" ? [] : [[name, value]];
  });
  return Object.fromEntries(found);
}

/** The saved file, with environment variables on top. */
export function loadSettings(env: Environment = process.env): Settings {
  return parseSettings({ ...readSavedSettings(env), ...settingsFromEnvironment(env) }, "the environment");
}
