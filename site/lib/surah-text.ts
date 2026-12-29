import type { Ayah } from "@/quran/store";

export type SurahText = { notice: string; surah: number; ayahs: Ayah[] };

export function surahFile(surah: number): string {
  return `${surah}.json`;
}

export function surahFileUrl(surah: number): string {
  return `/quran/${surahFile(surah)}`;
}
