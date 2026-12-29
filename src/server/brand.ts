import { readFile } from "node:fs/promises";
import { toStoredPicture } from "@/backgrounds/picture";
import { logger } from "./logger";
import { getSettings } from "./settings";

const LOGO_BOX = { width: 800, height: 240 };

let logo: Promise<Uint8Array | null> | null = null;

async function readLogo(path: string): Promise<Uint8Array | null> {
  if (path === "") return null;
  try {
    return await toStoredPicture(await readFile(path), LOGO_BOX);
  } catch {
    logger.warn({ path }, "the brand logo cannot be read, exports go without it");
    return null;
  }
}

export function getBrandLogo(): Promise<Uint8Array | null> {
  logo ??= readLogo(getSettings().brandLogo);
  return logo;
}
