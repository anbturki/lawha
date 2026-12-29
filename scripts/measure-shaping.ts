import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { QURAN_FONTS, QURAN_FONT_FACES } from "../src/domain/fonts";
import { groupMarksWithWords } from "../src/domain/mark-groups";
import { createFileQuranStore } from "../src/quran/file-store";
import type { WordBounds } from "../src/render/shaping";

/** Words that need the most from a font: a pause mark, small letters, joined pairs with vowels, and dots that move apart. */
const SAMPLE_PLACES = [
  { surah: 1, ayah: 1, group: 2 },
  { surah: 2, ayah: 120, group: 7 },
  { surah: 2, ayah: 245, group: 13 },
  { surah: 2, ayah: 255, group: 11 },
  { surah: 2, ayah: 255, group: 18 },
  { surah: 21, ayah: 88, group: 6 },
];

const ROOT = join(import.meta.dir, "..");
const OUTPUT = join(ROOT, "src", "render", "shaping-samples.ts");

const store = createFileQuranStore(join(ROOT, "data", "tanzil"));
const words = await Promise.all(
  SAMPLE_PLACES.map(async ({ surah, ayah, group }) => {
    const [verse] = await store.getAyahs({ surah, from: ayah, to: ayah });
    const word = groupMarksWithWords(verse?.textUthmani ?? "")[group];
    if (word === undefined) throw new Error(`No word ${group} in ${surah}:${ayah}`);
    return word;
  }),
);

const bundle = await Bun.build({ entrypoints: [join(ROOT, "src", "render", "shaping.ts")], target: "browser", format: "esm" });
const source = await bundle.outputs[0]?.text();
if (source === undefined) throw new Error("The measuring code was not built");

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
const samples: Record<string, { word: string; bounds: WordBounds }[]> = {};
for (const fontId of QURAN_FONTS) {
  const file = await readFile(join(ROOT, "node_modules", "@fontsource", fontId, "files", `${fontId}-arabic-400-normal.woff2`));
  samples[fontId] = await page.evaluate(
    async ({ source, family, data, fontId, words }) => {
      const font = new FontFace(family, `url(data:font/woff2;base64,${data})`);
      document.fonts.add(await font.load());
      const shaping = await import(URL.createObjectURL(new Blob([source], { type: "text/javascript" })));
      const canvas = document.createElement("canvas");
      document.body.append(canvas);
      const context = canvas.getContext("2d");
      return words.map((word) => {
        const bounds: Record<string, number> = shaping.measureWord(context, word, fontId);
        const rounded = Object.fromEntries(Object.entries(bounds).map(([side, value]) => [side, Math.round(value)]));
        return { word, bounds: rounded as WordBounds };
      });
    },
    { source, family: QURAN_FONT_FACES[fontId].family, data: file.toString("base64"), fontId, words },
  );
}
await browser.close();

await writeFile(
  OUTPUT,
  `// Written by \`bun run measure:shaping\`. Do not edit.
import type { QuranFontId } from "@/domain/fonts";
import type { WordBounds } from "./shaping";

export const SHAPING_SAMPLES: Record<QuranFontId, { word: string; bounds: WordBounds }[]> = ${JSON.stringify(samples, null, 2)};
`,
);
