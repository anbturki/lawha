import { homeFolder, homePaths } from "@/settings/home";
import { loadSettings } from "@/settings/load";
import type { Settings } from "@/settings/schema";

let settings: Settings | null = null;

export function getSettings(): Settings {
  settings ??= loadSettings();
  return settings;
}

export function getPaths() {
  const paths = homePaths(homeFolder());
  return { ...paths, backgrounds: getSettings().backgroundsFolder || paths.backgrounds };
}

/** Where the installed package is. The start command sets it, since people run Lawha from any folder. */
export function getPackageFolder(): string {
  return process.env.LAWHA_PACKAGE ?? process.cwd();
}

export const HOST = "127.0.0.1";

export function getOwnOrigin(): string {
  return `http://${HOST}:${getSettings().port}`;
}
