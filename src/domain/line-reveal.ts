import { ayahEndMarker } from "./arabic-digits";
import { fitFontSize, textLines } from "./card-layout";
import type { Ratio } from "./constants";
import type { QuranFontId } from "./fonts";
import { isWordToken } from "./mark-groups";
import type { WordSegment } from "./word-segment";

export const REVEAL_MIN_LINES = 3;
export const REVEAL_LEAD_MS = 1200;

type PlanInput = { ratio: Ratio; fontId: QuranFontId; text: string; number: number };

function wordCount(line: string): number {
  return line.split(" ").filter(isWordToken).length;
}

function allAtOnce(lines: string[]): number[] {
  return lines.map(() => 0);
}

function firstWordStart(index: number, count: number, startsSoFar: number[], spokenStart: number | undefined): number | undefined {
  if (index === 0) return 0;
  if (count === 0) return startsSoFar[index - 1];
  return spokenStart;
}

/** Without a time for every word, a guess could hide words that are being read. So every line is shown. */
export function lineStartTimes(lines: string[], segments: WordSegment[]): number[] {
  const wordsPerLine = lines.map(wordCount);
  const totalWords = wordsPerLine.reduce((sum, count) => sum + count, 0);
  if (totalWords === 0 || segments.length !== totalWords) return allAtOnce(lines);

  const startByPosition = new Map(segments.map((segment) => [segment.position, segment.startMs]));
  const starts: number[] = [];
  let wordsBefore = 0;
  for (const [index, count] of wordsPerLine.entries()) {
    const start = firstWordStart(index, count, starts, startByPosition.get(wordsBefore + 1));
    if (start === undefined) return allAtOnce(lines);
    starts.push(start);
    wordsBefore += count;
  }
  return starts;
}

export function visibleLinesAt(starts: number[], timeMs: number): number {
  return starts.filter((start) => start <= timeMs + REVEAL_LEAD_MS).length;
}

export function shouldReveal(lines: string[]): boolean {
  return lines.length >= REVEAL_MIN_LINES;
}

export function planAyahLines({ ratio, fontId, text, number }: PlanInput): string[] {
  const fontSize = fitFontSize({ ratio, fontId, verses: [{ textUthmani: text, number }], hasReciter: true });
  return textLines(ratio, fontId, fontSize, `${text} ${ayahEndMarker(number)}`);
}
