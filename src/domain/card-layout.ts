import { ayahEndMarker } from "./arabic-digits";
import { OUTPUT_SIZES, SAFE_ZONES, type Ratio } from "./constants";
import type { QuranFontId } from "./fonts";
import { lettersPerLine, splitIntoLines } from "./text-lines";

export const MIN_FONT_SIZE = 22;
export const CARD_BASE_PADDING = 92;
const MAX_FONT_SIZE = 140;
const HEADER_HEIGHT = 250;
const RECITER_FOOTER_HEIGHT = 300;
const PLAIN_FOOTER_HEIGHT = 80;
const SECTION_GAPS = 40;
export const LINE_HEIGHT_RATIO = 2.15;
/** The lowest and highest vowel marks reach almost half a letter outside their line. */
export const MARK_ROOM_RATIO = 0.5;

export class CardLayoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CardLayoutError";
  }
}

type FitInput = { ratio: Ratio; fontId: QuranFontId; verses: { textUthmani: string; number: number }[]; hasReciter: boolean };

export function cardPadding(ratio: Ratio): { top: number; bottom: number } {
  const safeZone = SAFE_ZONES[ratio];
  return {
    top: Math.max(CARD_BASE_PADDING, safeZone.top),
    bottom: Math.max(CARD_BASE_PADDING, safeZone.bottom),
  };
}

export function textAreaHeight(ratio: Ratio, hasReciter: boolean): number {
  const padding = cardPadding(ratio);
  const footer = hasReciter ? RECITER_FOOTER_HEIGHT : PLAIN_FOOTER_HEIGHT;
  return OUTPUT_SIZES[ratio].height - padding.top - padding.bottom - HEADER_HEIGHT - footer - SECTION_GAPS;
}

export function textLines(ratio: Ratio, fontId: QuranFontId, fontSize: number, text: string): string[] {
  const width = OUTPUT_SIZES[ratio].width - CARD_BASE_PADDING * 2;
  return splitIntoLines(text, lettersPerLine(width, fontId, fontSize));
}

export function fitFontSize({ ratio, fontId, verses, hasReciter }: FitInput): number {
  const text = verses.map((verse) => `${verse.textUthmani} ${ayahEndMarker(verse.number)}`).join(" ");
  const available = textAreaHeight(ratio, hasReciter);
  for (let size = MAX_FONT_SIZE; size >= MIN_FONT_SIZE; size--) {
    const lineCount = textLines(ratio, fontId, size, text).length;
    const height = size * (lineCount * LINE_HEIGHT_RATIO + MARK_ROOM_RATIO * 2);
    if (height <= available) return size;
  }
  throw new CardLayoutError(`The verses are too long for ${ratio}. Pick fewer verses or a taller shape.`);
}
