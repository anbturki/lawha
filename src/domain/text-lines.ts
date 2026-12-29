import { QURAN_FONT_FACES, type QuranFontId } from "./fonts";
import { groupMarksWithWords } from "./mark-groups";

/** Vowel marks sit above and below the letters, so they take no width. */
const MARKS = /\p{M}/gu;

export function letterCount(text: string): number {
  return text.replace(MARKS, "").length;
}

export function lettersPerLine(width: number, fontId: QuranFontId, fontSize: number): number {
  return Math.floor(width / (fontSize * QURAN_FONT_FACES[fontId].letterWidth));
}

export function splitIntoLines(text: string, maxLetters: number): string[] {
  const lines: string[] = [];
  let current = "";
  for (const word of groupMarksWithWords(text).filter((part) => part.length > 0)) {
    const candidate = current === "" ? word : `${current} ${word}`;
    if (current === "" || letterCount(candidate) <= maxLetters) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current !== "") lines.push(current);
  return lines;
}
