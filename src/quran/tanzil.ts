import { createHash } from "node:crypto";
import type { Ayah, Surah } from "./store";

export const TEXT_FILE = "quran-uthmani.xml";
export const METADATA_FILE = "quran-data.xml";

/** SHA-256 of the files exactly as tanzil.net serves them. The text may be copied but never changed. */
export const TANZIL_CHECKSUMS = {
  [TEXT_FILE]: "8c5aeae20363a98f6963720d29fce040ca8b56a8e75f8b564c257fce7f6d0417",
  [METADATA_FILE]: "8867c1d88191472adec9db694b3cd9f135b1a2ef580574d32cf888dcb22c5c7a",
} as const;

export type TanzilFile = keyof typeof TANZIL_CHECKSUMS;

export const SURAH_COUNT = 114;
export const AYAH_COUNT = 6236;
export const PAGE_COUNT = 604;
const JUZ_COUNT = 30;

export class QuranTextError extends Error {
  constructor(message: string) {
    super(`${message} Install Lawha again to get the original file from tanzil.net.`);
    this.name = "QuranTextError";
  }
}

export function assertUnchanged(file: TanzilFile, bytes: Uint8Array): void {
  const checksum = createHash("sha256").update(bytes).digest("hex");
  if (checksum !== TANZIL_CHECKSUMS[file]) throw new QuranTextError(`The Quran file ${file} was changed or damaged.`);
}

type Attributes = Record<string, string>;
type Place = { surah: number; ayah: number };

function elements(xml: string, name: string): Attributes[] {
  const pattern = new RegExp(`<${name} ([^>]*?)/?>`, "g");
  return [...xml.matchAll(pattern)].map(([, body = ""]) =>
    Object.fromEntries([...body.matchAll(/([a-z]+)="([^"]*)"/g)].map(([, key = "", value = ""]) => [key, value])),
  );
}

function required(attributes: Attributes, name: string): string {
  const value = attributes[name];
  if (value === undefined) throw new QuranTextError(`A Quran file has an entry without "${name}".`);
  return value;
}

function places(xml: string, name: string, count: number): Place[] {
  const found = elements(xml, name).map((entry) => ({ surah: Number(required(entry, "sura")), ayah: Number(required(entry, "aya")) }));
  if (found.length !== count) throw new QuranTextError(`Expected ${count} "${name}" entries, found ${found.length}.`);
  return found;
}

function isAtOrAfter(place: Place, start: Place): boolean {
  return place.surah > start.surah || (place.surah === start.surah && place.ayah >= start.ayah);
}

/** Verses arrive in order, so the current page or juz only ever moves forward. */
function createCounter(starts: Place[]): (place: Place) => number {
  let current = 0;
  return (place) => {
    for (let next = starts[current]; next !== undefined && isAtOrAfter(place, next); next = starts[current]) current += 1;
    return current;
  };
}

export type QuranText = { surahs: Surah[]; ayahs: Ayah[] };

export function parseTanzil(textXml: string, metadataXml: string): QuranText {
  const pageOf = createCounter(places(metadataXml, "page", PAGE_COUNT));
  const juzOf = createCounter(places(metadataXml, "juz", JUZ_COUNT));
  const ayahs: Ayah[] = [];

  const surahBlocks = textXml.split("<sura ").slice(1);
  for (const [index, block] of surahBlocks.entries()) {
    const surah = index + 1;
    for (const entry of elements(block, "aya")) {
      const number = Number(required(entry, "index"));
      ayahs.push({
        surah,
        number,
        key: `${surah}:${number}`,
        textUthmani: required(entry, "text"),
        page: pageOf({ surah, ayah: number }),
        juz: juzOf({ surah, ayah: number }),
        bismillah: entry.bismillah,
      });
    }
  }

  const surahs = elements(metadataXml, "sura").map((entry): Surah => {
    const number = Number(required(entry, "index"));
    const own = ayahs.filter((ayah) => ayah.surah === number);
    const versesCount = Number(required(entry, "ayas"));
    if (own.length !== versesCount) throw new QuranTextError(`Surah ${number} should have ${versesCount} verses, found ${own.length}.`);
    return {
      number,
      nameArabic: required(entry, "name"),
      nameSimple: required(entry, "tname"),
      versesCount,
      pages: [own[0]?.page ?? 0, own[own.length - 1]?.page ?? 0],
    };
  });

  if (surahs.length !== SURAH_COUNT || ayahs.length !== AYAH_COUNT) throw new QuranTextError("The Quran file is not complete.");
  return { surahs, ayahs };
}
