import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { notFound } from "next/navigation";
import { createFileQuranStore } from "@/quran/file-store";
import { SURAH_COUNT, TEXT_FILE } from "@/quran/tanzil";
import { surahFile, type SurahText } from "~/lib/surah-text";

export const dynamic = "force-static";
export const dynamicParams = false;

const TEXT_FOLDER = join(process.cwd(), "..", "data", "tanzil");
const store = createFileQuranStore(TEXT_FOLDER);

const SURAH_NUMBERS = Array.from({ length: SURAH_COUNT }, (_, index) => index + 1);

/** The terms of the text ask for this notice in every file that holds a large part of it. */
async function tanzilNotice(): Promise<string> {
  const original = await readFile(join(TEXT_FOLDER, TEXT_FILE), "utf8");
  const notice = /<!--([\s\S]*?)-->/.exec(original)?.[1];
  if (notice === undefined) throw new Error("The Tanzil file has no copyright notice");
  return notice.trim();
}

export async function GET(_request: Request, { params }: RouteContext<"/quran/[file]">) {
  const { file } = await params;
  const number = SURAH_NUMBERS.find((candidate) => surahFile(candidate) === file);
  if (number === undefined) notFound();
  const { versesCount } = await store.getSurah(number);
  const body: SurahText = { notice: await tanzilNotice(), surah: number, ayahs: await store.getAyahs({ surah: number, from: 1, to: versesCount }) };
  return Response.json(body);
}

export function generateStaticParams() {
  return SURAH_NUMBERS.map((number) => ({ file: surahFile(number) }));
}
