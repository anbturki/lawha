import { toArabicDigits } from "@/domain/arabic-digits";
import { surahTitle } from "@/domain/surah-title";
import type { Ayah } from "@/quran/store";
import { creditLines } from "./credit";

export function subtitleFor(ayahs: Ayah[]): string {
  const first = ayahs[0];
  const last = ayahs[ayahs.length - 1];
  if (first === undefined || last === undefined) return "";
  const from = toArabicDigits(first.number);
  const ayahPart = ayahs.length === 1 ? `الآية ${from}` : `الآيات ${from} - ${toArabicDigits(last.number)}`;
  return `${ayahPart} · الجزء ${toArabicDigits(first.juz)} · الصفحة ${toArabicDigits(first.page)}`;
}

function withoutSpaces(text: string): string {
  return text.replace(/\s/g, "");
}

/** False when something changed the words of a photo card on the page, such as the translation of a browser. */
export function hasCardText(card: HTMLElement, ayahs: Ayah[], surahNameArabic: string): boolean {
  const verses = ayahs.flatMap(({ textUthmani, number }) => [textUthmani, toArabicDigits(number)]);
  const expected = [surahTitle(surahNameArabic), subtitleFor(ayahs), ...verses, ...creditLines(false)].join("");
  return withoutSpaces(card.textContent) === withoutSpaces(expected);
}
