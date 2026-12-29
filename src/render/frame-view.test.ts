import { describe, expect, test } from "bun:test";
import type { Ayah } from "@/quran/store";
import { buildFrameView } from "./frame-view";

function ayah(number: number, text: string): Ayah {
  return { surah: 18, number, key: `18:${number}`, textUthmani: text, page: 295, juz: 15 };
}

const LONG_TEXT = Array.from({ length: 44 }, (_, index) => `كلمة${"ا".repeat(index % 3)}`).join(" ");
const AYAHS = [ayah(19, LONG_TEXT), ayah(20, "قال زيد")];
const BASE = { ratio: "9:16", fontId: "amiri-quran" } as const;

describe("buildFrameView", () => {
  test("returns every ayah untouched when no frame is asked for", () => {
    expect(buildFrameView({ ...BASE, ayahs: AYAHS, ayahNumber: null, visible: null, activeNumber: null })).toEqual({
      ayahs: AYAHS,
      reveal: null,
      activeAyahKey: null,
    });
  });

  test("shows only the chosen ayah with its lines revealed up to the visible count", () => {
    const view = buildFrameView({ ...BASE, ayahs: AYAHS, ayahNumber: 19, visible: 2, activeNumber: null });
    expect(view?.ayahs).toEqual([AYAHS[0]]);
    expect(view?.reveal?.visible).toBe(2);
    expect(view?.reveal?.lines.length).toBeGreaterThan(2);
  });

  test("clamps a visible count larger than the number of lines", () => {
    const view = buildFrameView({ ...BASE, ayahs: AYAHS, ayahNumber: 19, visible: 999, activeNumber: null });
    expect(view?.reveal?.visible).toBe(view?.reveal?.lines.length);
  });

  test("shows a short ayah whole, without a reveal", () => {
    const view = buildFrameView({ ...BASE, ayahs: AYAHS, ayahNumber: 20, visible: 1, activeNumber: null });
    expect(view).toEqual({ ayahs: [AYAHS[1]], reveal: null, activeAyahKey: null });
  });

  test("marks the ayah being recited when all ayahs are shown together", () => {
    const view = buildFrameView({ ...BASE, ayahs: AYAHS, ayahNumber: null, visible: null, activeNumber: 20 });
    expect(view).toEqual({ ayahs: AYAHS, reveal: null, activeAyahKey: "18:20" });
  });

  test("is null when the chosen ayah is not in the range", () => {
    expect(buildFrameView({ ...BASE, ayahs: AYAHS, ayahNumber: 25, visible: 1, activeNumber: null })).toBeNull();
    expect(buildFrameView({ ...BASE, ayahs: AYAHS, ayahNumber: null, visible: null, activeNumber: 25 })).toBeNull();
  });
});
