import type { Ratio } from "@/domain/constants";
import type { QuranFontId } from "@/domain/fonts";
import { planAyahLines, shouldReveal } from "@/domain/line-reveal";
import type { Ayah } from "@/quran/store";
import type { LineReveal } from "./ShareCard";

type FrameInput = {
  ayahs: Ayah[];
  ratio: Ratio;
  fontId: QuranFontId;
  ayahNumber: number | null;
  visible: number | null;
  activeNumber: number | null;
};

export type FrameView = { ayahs: Ayah[]; reveal: LineReveal | null; activeAyahKey: string | null };

function singleAyahView(input: FrameInput, chosen: Ayah): FrameView {
  const lines = planAyahLines({ ratio: input.ratio, fontId: input.fontId, text: chosen.textUthmani, number: chosen.number });
  if (!shouldReveal(lines) || input.visible === null) return { ayahs: [chosen], reveal: null, activeAyahKey: null };
  return { ayahs: [chosen], reveal: { lines, visible: Math.min(input.visible, lines.length) }, activeAyahKey: null };
}

export function buildFrameView(input: FrameInput): FrameView | null {
  if (input.ayahNumber !== null) {
    const chosen = input.ayahs.find((ayah) => ayah.number === input.ayahNumber);
    return chosen === undefined ? null : singleAyahView(input, chosen);
  }
  if (input.activeNumber === null) return { ayahs: input.ayahs, reveal: null, activeAyahKey: null };
  const active = input.ayahs.find((ayah) => ayah.number === input.activeNumber);
  return active === undefined ? null : { ayahs: input.ayahs, reveal: null, activeAyahKey: active.key };
}
