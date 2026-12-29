import { QURAN_FONT_FACES, type QuranFontId } from "@/domain/fonts";
import { SHAPING_SAMPLES } from "./shaping-samples";

const SAMPLE_SIZE_PX = 100;
const SAMPLE_AREA = { width: 900, height: 500, startX: 800, baselineY: 270 } as const;
const VISIBLE_ALPHA = 40;
const TOLERANCE_PX = 3;

/** Distances from the start of the word and from its baseline to the outermost pixels drawn. */
export type WordBounds = { width: number; left: number; right: number; top: number; bottom: number };

/**
 * Joins the letters and places the marks as the page does. The language picks the Arabic forms of a font: Safari reads
 * it when the font is set, and only from a canvas that is on the page. Without the last two lines Chrome shapes word by
 * word and lifts the pause marks.
 */
export function setShapedFont(context: CanvasRenderingContext2D, font: string, language: string): void {
  context.canvas.lang = language;
  context.font = font;
  context.fontKerning = "normal";
  context.textRendering = "optimizeLegibility";
}

/** Reads the pixels, because Safari on a phone reports other edges than it draws. */
export function measureWord(context: CanvasRenderingContext2D, word: string, fontId: QuranFontId): WordBounds {
  const { width, height, startX, baselineY } = SAMPLE_AREA;
  context.canvas.width = width;
  context.canvas.height = height;
  setShapedFont(context, `400 ${SAMPLE_SIZE_PX}px '${QURAN_FONT_FACES[fontId].family}', serif`, "ar");
  context.direction = "rtl";
  context.textAlign = "right";
  context.textBaseline = "alphabetic";
  context.fillText(word, startX, baselineY);

  const { data } = context.getImageData(0, 0, width, height);
  const ink: Record<"left" | "right" | "top" | "bottom", number> = { left: width, right: 0, top: height, bottom: 0 };
  for (let index = 0; index < width * height; index += 1) {
    if ((data[index * 4 + 3] ?? 0) <= VISIBLE_ALPHA) continue;
    const x = index % width;
    const y = Math.floor(index / width);
    ink.left = Math.min(ink.left, x);
    ink.right = Math.max(ink.right, x + 1);
    ink.top = Math.min(ink.top, y);
    ink.bottom = Math.max(ink.bottom, y + 1);
  }
  return {
    width: context.measureText(word).width,
    left: startX - ink.left,
    right: ink.right - startX,
    top: baselineY - ink.top,
    bottom: ink.bottom - baselineY,
  };
}

/** True when this browser draws the sample words as the installed app does. Uses up the canvas. */
export function isShapedCorrectly(context: CanvasRenderingContext2D, fontId: QuranFontId): boolean {
  return SHAPING_SAMPLES[fontId].every(({ word, bounds }) => {
    const measured = measureWord(context, word, fontId);
    return (Object.keys(bounds) as (keyof WordBounds)[]).every((side) => Math.abs(measured[side] - bounds[side]) <= TOLERANCE_PX);
  });
}
