import { DEFAULT_BACKGROUND_ID, isBuiltInBackground } from "@/backgrounds/built-in";
import { DIM_LEVEL_NAMES, EXPORT_KIND, type DimLevelName, type ExportKind, type Ratio } from "@/domain/constants";
import { ONE_AT_A_TIME, type DisplayMode } from "@/domain/display-mode";
import type { QuranFontId } from "@/domain/fonts";
import type { ReciterId } from "@/reciters/constants";

export type EditorState = {
  surah: number;
  versesCount: number;
  from: number;
  to: number;
  ratio: Ratio;
  reciterId: ReciterId;
  backgroundId: string;
  dim: DimLevelName;
  kind: ExportKind;
  showBrand: boolean;
  fontId: QuranFontId;
  display: DisplayMode;
};

type EditorInit = {
  surah: number;
  ayah: number;
  versesCount: number;
  reciterId: ReciterId;
  fontId: QuranFontId;
  ratio: Ratio;
  hasAudio: boolean;
};

const FIRST_AYAH = 1;
const [NO_DIM, , PHOTO_DIM] = DIM_LEVEL_NAMES;

export function createEditorState(init: EditorInit): EditorState {
  return {
    surah: init.surah,
    versesCount: init.versesCount,
    from: init.ayah,
    to: init.ayah,
    ratio: init.ratio,
    reciterId: init.reciterId,
    backgroundId: DEFAULT_BACKGROUND_ID,
    dim: NO_DIM,
    kind: init.hasAudio ? EXPORT_KIND.video : EXPORT_KIND.photo,
    showBrand: true,
    fontId: init.fontId,
    display: ONE_AT_A_TIME,
  };
}

function withinSurah(state: EditorState, ayah: number): number {
  return Math.min(Math.max(ayah, FIRST_AYAH), state.versesCount);
}

export function setFrom(state: EditorState, value: number): EditorState {
  const from = withinSurah(state, value);
  return { ...state, from, to: Math.max(state.to, from) };
}

export function setTo(state: EditorState, value: number): EditorState {
  const to = withinSurah(state, value);
  return { ...state, to, from: Math.min(state.from, to) };
}

/** The drawn backgrounds are made to be read on. A photo needs some shade first. */
export function setBackground(state: EditorState, backgroundId: string): EditorState {
  return { ...state, backgroundId, dim: isBuiltInBackground(backgroundId) ? NO_DIM : PHOTO_DIM };
}

export function toggleBrand(state: EditorState): EditorState {
  return { ...state, showBrand: !state.showBrand };
}
