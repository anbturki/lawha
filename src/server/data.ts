import { cacheLife } from "next/cache";
import type { AyahRange } from "@/domain/range";
import type { Ayah, Surah } from "@/quran/store";
import { getQuranStore } from "./services";

export async function loadMushafPage(page: number): Promise<Ayah[]> {
  "use cache";
  cacheLife("hours");
  return getQuranStore().getPage(page);
}

export async function loadAyahs(range: AyahRange): Promise<Ayah[]> {
  "use cache";
  cacheLife("hours");
  return getQuranStore().getAyahs(range);
}

export async function loadSurah(number: number): Promise<Surah> {
  "use cache";
  cacheLife("hours");
  return getQuranStore().getSurah(number);
}

export async function loadSurahs(): Promise<Surah[]> {
  "use cache";
  cacheLife("hours");
  return getQuranStore().listSurahs();
}
