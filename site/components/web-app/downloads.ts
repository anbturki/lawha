import type { BuiltInBackgroundId } from "@/backgrounds/built-in";
import type { Ratio } from "@/domain/constants";
import { QURAN_FONT_FACES, type QuranFontId } from "@/domain/fonts";
import type { Ayah } from "@/quran/store";
import { backgroundFileUrl } from "~/lib/backgrounds";
import { surahFileUrl, type SurahText } from "~/lib/surah-text";

type FontFile = { family: string; weight: string; url: URL };

const QURAN_FONT_URLS: Record<QuranFontId, URL> = {
  "amiri-quran": new URL("@fontsource/amiri-quran/files/amiri-quran-arabic-400-normal.woff2", import.meta.url),
  amiri: new URL("@fontsource/amiri/files/amiri-arabic-400-normal.woff2", import.meta.url),
  "scheherazade-new": new URL("@fontsource/scheherazade-new/files/scheherazade-new-arabic-400-normal.woff2", import.meta.url),
  "noto-naskh-arabic": new URL("@fontsource/noto-naskh-arabic/files/noto-naskh-arabic-arabic-400-normal.woff2", import.meta.url),
};

/** The fonts of the header and the credit line of every card. */
const FRAME_FONTS: FontFile[] = [
  { family: "Aref Ruqaa", weight: "700", url: new URL("@fontsource/aref-ruqaa/files/aref-ruqaa-arabic-700-normal.woff2", import.meta.url) },
  { family: "Noto Sans Arabic", weight: "400", url: new URL("@fontsource/noto-sans-arabic/files/noto-sans-arabic-arabic-400-normal.woff2", import.meta.url) },
  { family: "Geist Variable", weight: "100 900", url: new URL("@fontsource-variable/geist/files/geist-latin-wght-normal.woff2", import.meta.url) },
];

const kept = new Map<string, Promise<unknown>>();

/** Each file is asked for once. A failed one is forgotten, so that trying again asks for it again. */
function once<Value>(key: string, load: () => Promise<Value>): Promise<Value> {
  const found = kept.get(key) as Promise<Value> | undefined;
  if (found !== undefined) return found;
  const loading = load();
  kept.set(key, loading);
  loading.catch(() => kept.delete(key));
  return loading;
}

async function download(url: string | URL): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Download failed with ${response.status}`);
  return response;
}

function loadFont({ family, weight, url }: FontFile): Promise<void> {
  return once(url.href, async () => {
    const bytes = await (await download(url)).arrayBuffer();
    document.fonts.add(await new FontFace(family, bytes, { weight }).load());
  });
}

export async function loadFonts(fontId: QuranFontId): Promise<void> {
  const verseFont = { family: QURAN_FONT_FACES[fontId].family, weight: "400", url: QURAN_FONT_URLS[fontId] };
  await Promise.all([verseFont, ...FRAME_FONTS].map(loadFont));
}

export function loadSurah(surah: number): Promise<Ayah[]> {
  const url = surahFileUrl(surah);
  return once(url, async () => {
    const text: SurahText = await (await download(url)).json();
    return text.ayahs;
  });
}

export function loadBackground(id: BuiltInBackgroundId, ratio: Ratio): Promise<HTMLImageElement> {
  const url = backgroundFileUrl(id, ratio);
  return once(url, async () => {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  });
}
