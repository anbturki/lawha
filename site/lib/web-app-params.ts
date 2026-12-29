import { DEFAULT_BACKGROUND_ID, isBuiltInBackground, type BuiltInBackgroundId } from "@/backgrounds/built-in";
import { DEFAULT_MAX_VERSES, NO_DIM, RATIOS, isDimLevelName, isRatio, type DimLevelName, type Ratio } from "@/domain/constants";
import { DEFAULT_QURAN_FONT, isQuranFontId, type QuranFontId } from "@/domain/fonts";
import { clampRange } from "@/domain/range";

export const PANELS = ["verses", "shape", "font", "background"] as const;
export type Panel = (typeof PANELS)[number];

/** What the visitor chose. All of it is in the address, except their own photo. */
export type Choices = {
  surah: number;
  from: number;
  to: number;
  ratio: Ratio;
  fontId: QuranFontId;
  backgroundId: BuiltInBackgroundId;
  dim: DimLevelName;
  panel: Panel;
  isInstallOpen: boolean;
};

export type SurahChoice = { number: number; nameArabic: string; nameSimple: string; versesCount: number };

const PARAMS = { surah: "surah", from: "from", to: "to", ratio: "shape", fontId: "font", backgroundId: "background", dim: "shade", panel: "panel", install: "install" } as const;

const START = { surah: 94, from: 5, to: 6 };
const [DEFAULT_RATIO] = RATIOS;
const [DEFAULT_PANEL] = PANELS;
const WHOLE_NUMBER = /^\d{1,3}$/;

function readNumber(params: URLSearchParams, name: string): number | null {
  const value = params.get(name) ?? "";
  return WHOLE_NUMBER.test(value) ? Number(value) : null;
}

/** Keeps the first verse and drops the end when a range is longer than one picture may hold. */
export function withinLimits(from: number, to: number, versesCount: number): { from: number; to: number } {
  const range = clampRange({ surah: 0, from, to }, versesCount);
  return { from: range.from, to: Math.min(range.to, range.from + DEFAULT_MAX_VERSES - 1) };
}

function readVerses(params: URLSearchParams, surahs: SurahChoice[]): Pick<Choices, "surah" | "from" | "to"> {
  const asked = readNumber(params, PARAMS.surah);
  const surah = surahs.find(({ number }) => number === asked);
  if (surah === undefined) return START;
  const from = readNumber(params, PARAMS.from) ?? 1;
  const to = readNumber(params, PARAMS.to) ?? from;
  return { surah: surah.number, ...withinLimits(from, to, surah.versesCount) };
}

/** An address can be written by anyone, so a value that is not one of the choices becomes the default. */
export function readChoices(params: URLSearchParams, surahs: SurahChoice[]): Choices {
  const ratio = params.get(PARAMS.ratio);
  const fontId = params.get(PARAMS.fontId);
  const backgroundId = params.get(PARAMS.backgroundId) ?? "";
  const dim = params.get(PARAMS.dim);
  return {
    ...readVerses(params, surahs),
    ratio: isRatio(ratio) ? ratio : DEFAULT_RATIO,
    fontId: isQuranFontId(fontId) ? fontId : DEFAULT_QURAN_FONT,
    backgroundId: isBuiltInBackground(backgroundId) ? backgroundId : DEFAULT_BACKGROUND_ID,
    dim: isDimLevelName(dim) ? dim : NO_DIM,
    panel: PANELS.find((panel) => panel === params.get(PARAMS.panel)) ?? DEFAULT_PANEL,
    isInstallOpen: params.has(PARAMS.install),
  };
}

export function toQuery(current: URLSearchParams, choices: Choices): string {
  const next = new URLSearchParams(current);
  next.set(PARAMS.surah, String(choices.surah));
  next.set(PARAMS.from, String(choices.from));
  next.set(PARAMS.to, String(choices.to));
  next.set(PARAMS.ratio, choices.ratio);
  next.set(PARAMS.fontId, choices.fontId);
  next.set(PARAMS.backgroundId, choices.backgroundId);
  next.set(PARAMS.dim, choices.dim);
  next.set(PARAMS.panel, choices.panel);
  next.delete(PARAMS.install);
  const query = next.toString();
  return choices.isInstallOpen ? `?${query}&${PARAMS.install}` : `?${query}`;
}
