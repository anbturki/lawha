import { isWordToken } from "./mark-groups";

export type WordSegment = { position: number; startMs: number; endMs: number };

const HAMZA_AND_SMALL_LETTERS = /[\u0621\u0640\u0670]/g;
const NOT_A_LETTER = /[^\u0621-\u064A\u0671-\u06D3]/g;

/** The consonant skeleton: two spellings of one word give the same result. */
export function wordSkeleton(word: string): string {
  return word
    .normalize("NFD")
    .replace(NOT_A_LETTER, "")
    .replace(HAMZA_AND_SMALL_LETTERS, "")
    .replace(/[\u0671\u0622\u0623\u0625]/g, "\u0627")
    .replace(/[\u0649\u0626]/g, "\u064A")
    .replace(/\u0624/g, "\u0648");
}

function areInOrder(segments: WordSegment[]): boolean {
  return segments.every((segment, index) => {
    const previousStart = segments[index - 1]?.startMs ?? 0;
    return segment.position === index + 1 && segment.startMs >= previousStart;
  });
}

/**
 * Word times count the words of the audio source, which splits a few verses differently from our text.
 * Times are used only when every word lines up. Otherwise there are none, and the verse is shown whole.
 */
export function alignSegments(text: string, sourceWords: string[], segments: WordSegment[]): WordSegment[] {
  const words = text.split(" ").filter(isWordToken);
  const sameCount = words.length === sourceWords.length && words.length === segments.length;
  if (!sameCount || !areInOrder(segments)) return [];
  const sameWords = words.every((word, index) => wordSkeleton(word) === wordSkeleton(sourceWords[index] ?? ""));
  return sameWords ? segments : [];
}
