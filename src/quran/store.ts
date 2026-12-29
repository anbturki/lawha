import type { AyahRange } from "@/domain/range";

export type Ayah = {
  surah: number;
  number: number;
  key: string;
  textUthmani: string;
  page: number;
  juz: number;
  /** Written before the first verse of most surahs, and not part of it. */
  bismillah?: string;
};

export type Surah = {
  number: number;
  nameArabic: string;
  nameSimple: string;
  versesCount: number;
  pages: [number, number];
};

export interface QuranStore {
  listSurahs(): Promise<Surah[]>;
  getSurah(number: number): Promise<Surah>;
  getAyahs(range: AyahRange): Promise<Ayah[]>;
  getPage(page: number): Promise<Ayah[]>;
}
