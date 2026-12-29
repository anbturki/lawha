import { randomUUID } from "node:crypto";
import type { Stats } from "node:fs";
import { chmod, lstat, mkdir, readdir, rename, rm, rmdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, resolve } from "node:path";
import { homeFolder, homePaths } from "@/settings/home";
import { SETTING_NAMES, parseSettings, type Settings } from "@/settings/schema";
import { UserError } from "./errors";

const PRIVATE_FILE = 0o600;
const PRIVATE_FOLDER = 0o700;
const MARKER_TEXT = "Lawha made this folder. `npx @aliturki/lawha uninstall` removes it.\n";

export function paths() {
  return homePaths(homeFolder());
}

async function entryAt(path: string): Promise<Stats | null> {
  try {
    return await lstat(path);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return null;
    throw error;
  }
}

export async function hasSettings(): Promise<boolean> {
  return (await entryAt(paths().settings)) !== null;
}

export async function homeExists(): Promise<boolean> {
  return (await entryAt(paths().home)) !== null;
}

async function refuseLink(path: string): Promise<void> {
  if ((await entryAt(path))?.isSymbolicLink()) throw new UserError(`${path} is a link, so Lawha will not write there. Put a real file or folder in its place.`);
}

/** Written beside the file and renamed, so it is never left half written. */
async function replaceFile(path: string, content: string): Promise<void> {
  await refuseLink(path);
  const draft = `${path}.${randomUUID()}.tmp`;
  try {
    await writeFile(draft, content, { flag: "wx", mode: PRIVATE_FILE });
    await rename(draft, path);
  } catch (error) {
    await rm(draft, { force: true });
    throw error;
  }
}

export async function prepareHome(): Promise<void> {
  const { home, marker } = paths();
  await refuseLink(home);
  const isNew = (await entryAt(home)) === null;
  await mkdir(home, { recursive: true, mode: PRIVATE_FOLDER });
  const isOurs = (await entryAt(marker)) !== null;
  if (!isOurs && !isNew && (await readdir(home)).length > 0) throw new UserError(`${home} already holds other files. Set LAWHA_HOME to a new folder.`);
  await chmod(home, PRIVATE_FOLDER);
  if (!isOurs) await replaceFile(marker, MARKER_TEXT);
}

/** Only what differs from the defaults, so better defaults reach people who set up long ago. */
export async function saveSettings(settings: Settings): Promise<string> {
  const defaults = parseSettings({}, "the defaults");
  const changed = SETTING_NAMES.filter((name) => settings[name] !== defaults[name]).map((name) => [name, settings[name]]);
  await prepareHome();
  const path = paths().settings;
  await replaceFile(path, `${JSON.stringify(Object.fromEntries(changed), null, 2)}\n`);
  return path;
}

export async function emptyWorkFolder(): Promise<void> {
  await rm(paths().work, { recursive: true, force: true });
}

export async function hasPhotos(): Promise<boolean> {
  try {
    return (await readdir(paths().backgrounds)).length > 0;
  } catch {
    return false;
  }
}

async function requireOwnHome(): Promise<void> {
  const { home, marker } = paths();
  const isTooWide = resolve(home) === homedir() || dirname(resolve(home)) === resolve(home);
  const isOurs = (await entryAt(home))?.isDirectory() === true && (await entryAt(marker))?.isFile() === true;
  if (isTooWide || !isOurs) throw new UserError(`${home} was not made by Lawha, so nothing was removed.`);
}

/** Removes only what Lawha writes. Anything else in the folder stays, and then the folder does too. */
export async function removeHome(withPhotos: boolean): Promise<{ isGone: boolean }> {
  await requireOwnHome();
  const { home, marker, settings, browsers, work, backgrounds } = paths();
  const targets = [settings, browsers, work];
  if (withPhotos || !(await hasPhotos())) targets.push(backgrounds);
  for (const target of targets) await rm(target, { recursive: true, force: true });
  if ((await readdir(home)).some((name) => resolve(home, name) !== marker)) return { isGone: false };
  await rm(marker, { force: true });
  await rmdir(home);
  return { isGone: true };
}
