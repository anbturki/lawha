import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describeBackground, isPhotoId, type Background } from "./catalogue";
import { ImageRejectedError, toStoredPicture } from "./picture";

const PHOTO_TYPE = "image/webp";
/** Large enough for the tallest export, 1080 x 1920. */
const PHOTO_BOX = { width: 2160, height: 1920 };

export type StoredImage = { bytes: Uint8Array; contentType: string };

export interface BackgroundStore {
  list(): Promise<Background[]>;
  save(bytes: Uint8Array): Promise<Background>;
  read(id: string): Promise<StoredImage>;
}

function isMissingFile(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

type PhotoFile = { name: string; modified: number };

async function describeFile(dir: string, name: string): Promise<PhotoFile[]> {
  try {
    return [{ name, modified: (await stat(join(dir, name))).mtimeMs }];
  } catch (error) {
    if (isMissingFile(error)) return [];
    throw error;
  }
}

export function createFileBackgroundStore(dir: string, maxBytes: number): BackgroundStore {
  async function list(): Promise<Background[]> {
    try {
      const names = (await readdir(dir)).filter(isPhotoId);
      const files = await Promise.all(names.map((name) => describeFile(dir, name)));
      return files.flat().sort((a, b) => b.modified - a.modified).map((entry) => describeBackground(entry.name));
    } catch (error) {
      if (isMissingFile(error)) return [];
      throw error;
    }
  }

  async function save(bytes: Uint8Array): Promise<Background> {
    if (bytes.length > maxBytes) throw new ImageRejectedError("The image is too large");
    const picture = await toStoredPicture(bytes, PHOTO_BOX);
    const id = `${randomUUID()}.webp`;
    await mkdir(dir, { recursive: true, mode: 0o700 });
    await writeFile(join(dir, id), picture, { flag: "wx" });
    return describeBackground(id);
  }

  async function read(id: string): Promise<StoredImage> {
    if (!isPhotoId(id)) throw new ImageRejectedError("Unknown background");
    return { bytes: await readFile(join(dir, id)), contentType: PHOTO_TYPE };
  }

  return { list, save, read };
}
