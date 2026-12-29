import { describe, expect, test } from "bun:test";
import { CardLayoutError, MIN_FONT_SIZE, cardPadding, fitFontSize, textAreaHeight } from "./card-layout";
import { OUTPUT_SIZES, SAFE_ZONES } from "./constants";
import { DEFAULT_QURAN_FONT, QURAN_FONTS } from "./fonts";

const KAHF_19_WORDS = 40;

function verse(words: number) {
  return { textUthmani: Array.from({ length: words }, () => "كلمة").join(" "), number: 19 };
}

describe("cardPadding", () => {
  test("keeps the reels and shorts safe zone free at the top and bottom of 9:16", () => {
    const padding = cardPadding("9:16");
    expect(padding.top).toBeGreaterThanOrEqual(SAFE_ZONES["9:16"].top);
    expect(padding.bottom).toBeGreaterThanOrEqual(SAFE_ZONES["9:16"].bottom);
  });

  test("uses only the plain margin for feed ratios", () => {
    expect(cardPadding("1:1")).toEqual({ top: 92, bottom: 92 });
    expect(cardPadding("4:5")).toEqual({ top: 92, bottom: 92 });
  });
});

describe("textAreaHeight", () => {
  test("never reaches into the safe zone of 9:16", () => {
    const { height } = OUTPUT_SIZES["9:16"];
    expect(textAreaHeight("9:16", true)).toBeLessThanOrEqual(height - SAFE_ZONES["9:16"].top - SAFE_ZONES["9:16"].bottom);
  });

  test("is smaller for 9:16 than for 4:5 because of the safe zone", () => {
    expect(textAreaHeight("9:16", true)).toBeLessThan(textAreaHeight("4:5", true));
  });
});

describe("fitFontSize", () => {
  test("fits one ayah at or above the minimum size in every ratio", () => {
    for (const ratio of ["9:16", "4:5", "1:1"] as const) {
      const size = fitFontSize({ ratio, fontId: DEFAULT_QURAN_FONT, verses: [verse(KAHF_19_WORDS)], hasReciter: true });
      expect(size).toBeGreaterThanOrEqual(MIN_FONT_SIZE);
    }
  });

  test("never grows as the text gets longer", () => {
    const sizes = [10, 40, 80].map((words) => fitFontSize({ ratio: "9:16", fontId: DEFAULT_QURAN_FONT, verses: [verse(words)], hasReciter: true }));
    expect(sizes[0]).toBeGreaterThanOrEqual(sizes[1]);
    expect(sizes[1]).toBeGreaterThanOrEqual(sizes[2]);
  });

  test("gives a square frame no larger a font than the tall frame", () => {
    const tall = fitFontSize({ ratio: "9:16", fontId: DEFAULT_QURAN_FONT, verses: [verse(KAHF_19_WORDS)], hasReciter: true });
    const square = fitFontSize({ ratio: "1:1", fontId: DEFAULT_QURAN_FONT, verses: [verse(KAHF_19_WORDS)], hasReciter: true });
    expect(square).toBeLessThanOrEqual(tall);
  });

  test("refuses text that cannot fit at the minimum size", () => {
    expect(() => fitFontSize({ ratio: "9:16", fontId: DEFAULT_QURAN_FONT, verses: Array.from({ length: 80 }, () => verse(20)), hasReciter: true })).toThrow(CardLayoutError);
  });

  test("fits every font at or above the minimum size", () => {
    for (const fontId of QURAN_FONTS) {
      expect(fitFontSize({ ratio: "9:16", fontId, verses: [verse(KAHF_19_WORDS)], hasReciter: true })).toBeGreaterThanOrEqual(MIN_FONT_SIZE);
    }
  });
});
