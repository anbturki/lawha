export const QURAN_FONTS = ["amiri-quran", "amiri", "scheherazade-new", "noto-naskh-arabic"] as const;
export type QuranFontId = (typeof QURAN_FONTS)[number];

export const DEFAULT_QURAN_FONT: QuranFontId = "amiri-quran";

/** `letterWidth` is the width of one letter in em, on the wide side of what was measured over the whole Quran. */
export type QuranFontFace = { label: string; family: string; letterWidth: number };

export const QURAN_FONT_FACES: Record<QuranFontId, QuranFontFace> = {
  "amiri-quran": { label: "Amiri Quran", family: "Amiri Quran", letterWidth: 0.46 },
  amiri: { label: "Amiri", family: "Amiri", letterWidth: 0.46 },
  "scheherazade-new": { label: "Scheherazade New", family: "Scheherazade New", letterWidth: 0.5 },
  "noto-naskh-arabic": { label: "Noto Naskh Arabic", family: "Noto Naskh Arabic", letterWidth: 0.5 },
};

export const FONT_SAMPLE = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ";

export function isQuranFontId(value: unknown): value is QuranFontId {
  return QURAN_FONTS.some((id) => id === value);
}

export function quranFontFamily(id: QuranFontId): string {
  return `'${QURAN_FONT_FACES[id].family}', serif`;
}
