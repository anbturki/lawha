export type AyahRange = { surah: number; from: number; to: number };

const FIRST_AYAH = 1;

function clampAyah(ayah: number, versesCount: number): number {
  return Math.min(Math.max(ayah, FIRST_AYAH), versesCount);
}

export function clampRange(range: AyahRange, versesCount: number): AyahRange {
  const first = clampAyah(range.from, versesCount);
  const second = clampAyah(range.to, versesCount);
  return { surah: range.surah, from: Math.min(first, second), to: Math.max(first, second) };
}

export function rangeLength(range: AyahRange): number {
  return range.to - range.from + 1;
}

export function isRangeAllowed(range: AyahRange, versesCount: number, maxVerses: number): boolean {
  const insideSurah = range.from >= FIRST_AYAH && range.to <= versesCount;
  const ordered = range.from <= range.to;
  return insideSurah && ordered && rangeLength(range) <= maxVerses;
}

export function rangeLabel(range: AyahRange): string {
  if (range.from === range.to) return `Verse ${range.from}`;
  return `Verses ${range.from} to ${range.to}`;
}
