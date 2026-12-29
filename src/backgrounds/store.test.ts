import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import sharp from "sharp";
import { ImageRejectedError } from "./picture";
import { createFileBackgroundStore } from "./store";

const MAX_BYTES = 1024 * 1024;
const JPEG_HEADER = [0xff, 0xd8, 0xff, 0xe0];
const EXE_HEADER = [0x4d, 0x5a, 0x90, 0x00];

function picture() {
  return sharp({ create: { width: 40, height: 60, channels: 3, background: "#7d2f38" } });
}

function bytes(header: number[], size = 64): Uint8Array {
  const data = new Uint8Array(size);
  data.set(header);
  return data;
}

let dir: string;

function store() {
  return createFileBackgroundStore(dir, MAX_BYTES);
}

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "backgrounds-"));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("file background store", () => {
  test("lists nothing for a missing folder", async () => {
    expect(await createFileBackgroundStore(join(dir, "missing"), MAX_BYTES).list()).toEqual([]);
  });

  test("saves a PNG and lists it", async () => {
    const saved = await store().save(await picture().png().toBuffer());
    const listed = await store().list();
    expect(listed.map((background) => background.id)).toEqual([saved.id]);
  });

  test("reads a saved JPEG back as a picture of the same size", async () => {
    const saved = await store().save(await picture().jpeg().toBuffer());
    const image = await store().read(saved.id);
    expect(image.contentType).toBe("image/webp");
    expect(await sharp(image.bytes).metadata()).toMatchObject({ width: 40, height: 60 });
  });

  test("rejects an executable and a file that only starts like a JPEG", async () => {
    await expect(store().save(bytes(EXE_HEADER))).rejects.toBeInstanceOf(ImageRejectedError);
    await expect(store().save(bytes(JPEG_HEADER, 4096))).rejects.toBeInstanceOf(ImageRejectedError);
    expect(await store().list()).toEqual([]);
  });

  test("rejects a file over the size limit", async () => {
    await expect(store().save(new Uint8Array(MAX_BYTES + 1))).rejects.toBeInstanceOf(ImageRejectedError);
  });

  test("stores a picture under a generated name inside the folder", async () => {
    await store().save(await picture().webp().toBuffer());
    expect(await readdir(dir)).toHaveLength(1);
    expect(await readdir(dirname(dir))).not.toContain("x.png");
  });

  test("refuses to read an id that is not a generated name", async () => {
    await expect(store().read("../../etc/passwd")).rejects.toBeInstanceOf(ImageRejectedError);
  });
});
