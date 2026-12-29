/** Pause marks and the sajda sign, then the ornate brackets around a verse number. */
const MARK_WITHOUT_LETTERS = /^(?:[\u06D6-\u06ED]+|\uFD3F.*\uFD3E)$/;
const ARABIC_LETTER = /[\u0621-\u064A\u0671-\u06D3]/;

export function isWordToken(token: string): boolean {
  return ARABIC_LETTER.test(token);
}

/** The text writes a pause mark as its own token. A line break before it would draw it without its word. */
export function groupMarksWithWords(text: string): string[] {
  const groups: string[] = [];
  for (const token of text.split(" ")) {
    const previous = groups.length - 1;
    if (MARK_WITHOUT_LETTERS.test(token) && previous >= 0) groups[previous] = `${groups[previous]} ${token}`;
    else groups.push(token);
  }
  return groups;
}
