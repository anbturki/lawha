import { describe, expect, test } from "bun:test";
import { DEFAULT_QURAN_FONT, QURAN_FONTS, QURAN_FONT_FACES, isQuranFontId, quranFontFamily } from "./fonts";

describe("quran fonts", () => {
  test("every font has a face with a family and a positive letter width", () => {
    for (const id of QURAN_FONTS) {
      expect(QURAN_FONT_FACES[id].family.length).toBeGreaterThan(0);
      expect(QURAN_FONT_FACES[id].letterWidth).toBeGreaterThan(0);
    }
  });

  test("the default is one of the fonts", () => {
    expect(isQuranFontId(DEFAULT_QURAN_FONT)).toBe(true);
  });

  test("rejects an unknown font id", () => {
    expect(isQuranFontId("comic-sans")).toBe(false);
    expect(isQuranFontId(null)).toBe(false);
  });

  test("builds a quoted css family with a serif fallback", () => {
    expect(quranFontFamily("amiri-quran")).toBe("'Amiri Quran', serif");
  });
});
