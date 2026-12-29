import { describe, expect, test } from "bun:test";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createFileQuranStore } from "./file-store";
import { AYAH_COUNT, METADATA_FILE, TEXT_FILE } from "./tanzil";
import { runQuranStoreContract } from "./testing/contract";

const DATA_DIR = new URL("../../data/tanzil", import.meta.url).pathname;

function createStore() {
  return Promise.resolve(createFileQuranStore(DATA_DIR));
}

describe("bundled Quran text", () => {
  test("holds 6236 verses, each one exactly as written in the Tanzil file", async () => {
    const store = createFileQuranStore(DATA_DIR);
    const lines = (await readFile(join(DATA_DIR, TEXT_FILE), "utf8")).split("\n").filter((line) => line.includes("<aya "));
    const surahs = await store.listSurahs();
    let total = 0;
    for (const surah of surahs) {
      const ayahs = await store.getAyahs({ surah: surah.number, from: 1, to: surah.versesCount });
      expect(ayahs).toHaveLength(surah.versesCount);
      for (const ayah of ayahs) {
        expect(lines[total]).toContain(`<aya index="${ayah.number}" text="${ayah.textUthmani}"`);
        total += 1;
      }
    }
    expect(total).toBe(AYAH_COUNT);
  });

  test("refuses a text with one changed vowel mark", async () => {
    const dir = await mkdtemp(join(tmpdir(), "lawha-text-"));
    try {
      const text = await readFile(join(DATA_DIR, TEXT_FILE), "utf8");
      await writeFile(join(dir, TEXT_FILE), text.replace("\u064E", "\u0650"));
      await writeFile(join(dir, METADATA_FILE), await readFile(join(DATA_DIR, METADATA_FILE)));
      await expect(createFileQuranStore(dir).listSurahs()).rejects.toThrow("changed or damaged");
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});

runQuranStoreContract("file store", createStore);
