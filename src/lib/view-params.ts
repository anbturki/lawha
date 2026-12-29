const VERSE_PARAM = "verse";
const SURAH_PARAM = "surah";
const VERSE_KEY = /^\d{1,3}:\d{1,3}$/;

type ReadableParams = { get(name: string): string | null; toString(): string };

export function readOpenVerse(params: ReadableParams): string | null {
  const key = params.get(VERSE_PARAM);
  return key !== null && VERSE_KEY.test(key) ? key : null;
}

export function withOpenVerse(pathname: string, params: ReadableParams, key: string | null): string {
  const next = new URLSearchParams(params.toString());
  if (key === null) next.delete(VERSE_PARAM);
  else next.set(VERSE_PARAM, key);
  const query = next.toString().replaceAll("%3A", ":");
  return query === "" ? pathname : `${pathname}?${query}`;
}

/** Many surahs start in the middle of a page, so the link says which one was meant. */
export function readChosenSurah(params: ReadableParams): number | null {
  const value = params.get(SURAH_PARAM);
  return value === null ? null : Number(value);
}

export function pagePath(page: number): string {
  return `/mushaf/${page}`;
}

export function surahPath(page: number, surah: number): string {
  return `${pagePath(page)}?${SURAH_PARAM}=${surah}`;
}
