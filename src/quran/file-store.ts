import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { AyahRange } from "@/domain/range";
import type { Ayah, QuranStore, Surah } from "./store";
import { METADATA_FILE, QuranTextError, TEXT_FILE, assertUnchanged, parseTanzil, type QuranText, type TanzilFile } from "./tanzil";

async function readOriginal(dir: string, file: TanzilFile): Promise<string> {
  let bytes: Buffer;
  try {
    bytes = await readFile(join(dir, file));
  } catch {
    throw new QuranTextError(`The Quran file ${file} is missing.`);
  }
  assertUnchanged(file, bytes);
  return bytes.toString("utf8");
}

export function createFileQuranStore(dir: string): QuranStore {
  let loading: Promise<QuranText> | null = null;

  async function load(): Promise<QuranText> {
    const [text, metadata] = await Promise.all([readOriginal(dir, TEXT_FILE), readOriginal(dir, METADATA_FILE)]);
    return parseTanzil(text, metadata);
  }

  function text(): Promise<QuranText> {
    loading ??= load();
    return loading;
  }

  async function listSurahs(): Promise<Surah[]> {
    return (await text()).surahs;
  }

  async function getSurah(number: number): Promise<Surah> {
    const surah = (await listSurahs()).find((candidate) => candidate.number === number);
    if (surah === undefined) throw new Error(`Unknown surah ${number}`);
    return surah;
  }

  async function getAyahs(range: AyahRange): Promise<Ayah[]> {
    const surah = await getSurah(range.surah);
    if (range.from < 1 || range.to > surah.versesCount || range.from > range.to) {
      throw new Error(`Verses ${range.from}-${range.to} are outside surah ${range.surah}`);
    }
    const { ayahs } = await text();
    return ayahs.filter((ayah) => ayah.surah === range.surah && ayah.number >= range.from && ayah.number <= range.to);
  }

  async function getPage(page: number): Promise<Ayah[]> {
    const { ayahs } = await text();
    return ayahs.filter((ayah) => ayah.page === page);
  }

  return { listSurahs, getSurah, getAyahs, getPage };
}
