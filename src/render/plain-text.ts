import { ayahEndMarker } from "@/domain/arabic-digits";
import type { Ayah } from "@/quran/store";
import { TEXT_SOURCE } from "./credit";

export function buildPlainText(ayahs: Ayah[], surahNameArabic: string): string {
  const first = ayahs[0];
  const last = ayahs[ayahs.length - 1];
  if (first === undefined || last === undefined) return "";
  const body = ayahs.map((ayah) => `${ayah.textUthmani} ${ayahEndMarker(ayah.number)}`).join(" ");
  const reference = first.number === last.number ? `${first.number}` : `${first.number}-${last.number}`;
  return `${body}\n(${surahNameArabic} ${reference})\n${TEXT_SOURCE}`;
}
