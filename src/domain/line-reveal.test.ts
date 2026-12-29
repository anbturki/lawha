import { describe, expect, test } from "bun:test";
import {
  REVEAL_LEAD_MS,
  REVEAL_MIN_LINES,
  lineStartTimes,
  planAyahLines,
  shouldReveal,
  visibleLinesAt,
} from "./line-reveal";
import { isWordToken } from "./mark-groups";
import { splitIntoLines } from "./text-lines";

describe("splitIntoLines", () => {
  test("breaks only at spaces and keeps every word", () => {
    const lines = splitIntoLines("aaa bbb ccc ddd eee", 8);
    expect(lines).toEqual(["aaa bbb", "ccc ddd", "eee"]);
    expect(lines.join(" ")).toBe("aaa bbb ccc ddd eee");
  });

  test("keeps a word longer than the limit on its own line", () => {
    expect(splitIntoLines("a longerthanlimit b", 5)).toEqual(["a", "longerthanlimit", "b"]);
  });

  test("returns one line for short text and none for empty text", () => {
    expect(splitIntoLines("abc def", 50)).toEqual(["abc def"]);
    expect(splitIntoLines("", 50)).toEqual([]);
  });
});

describe("isWordToken", () => {
  test("counts a token with letters and skips pause marks, numbers and the ayah marker", () => {
    expect(isWordToken("قَالَ")).toBe(true);
    expect(isWordToken("ۚ")).toBe(false);
    expect(isWordToken("\uFD3F١٩\uFD3E")).toBe(false);
  });
});

describe("lineStartTimes", () => {
  const word = (position: number, startMs: number) => ({ position, startMs, endMs: startMs + 100 });

  test("uses the start of the first word of each line when the segments match the words", () => {
    const text = ["قال زيد", "قال عمرو بكر", "قال \uFD3F٧\uFD3E"];
    const segments = [1, 2, 3, 4, 5, 6].map((position) => word(position, position * 1000));
    expect(lineStartTimes(text, segments)).toEqual([0, 3000, 6000]);
  });

  test("starts the first line at zero even when the voice starts later", () => {
    const segments = [word(1, 700), word(2, 1500)];
    expect(lineStartTimes(["قال", "زيد"], segments)).toEqual([0, 1500]);
  });

  test("shows every line from the start when there are no word times", () => {
    expect(lineStartTimes(["aaaa", "bbbb", "cccc"], [])).toEqual([0, 0, 0]);
  });

  test("shows every line from the start when the times do not match the words", () => {
    expect(lineStartTimes(["قال زيد", "قال بكر"], [word(1, 100), word(2, 900)])).toEqual([0, 0]);
  });

  test("starts a marker-only line together with the line before it", () => {
    const text = ["قال زيد", "\uFD3F٧\uFD3E"];
    const segments = [word(1, 100), word(2, 900)];
    expect(lineStartTimes(text, segments)).toEqual([0, 0]);
  });
});

describe("visibleLinesAt", () => {
  const starts = [0, 4000, 8000];

  test("shows the first line at the start", () => {
    expect(visibleLinesAt(starts, 0)).toBe(1);
  });

  test("reveals a line before it is spoken by the lead time", () => {
    expect(visibleLinesAt(starts, 4000 - REVEAL_LEAD_MS - 1)).toBe(1);
    expect(visibleLinesAt(starts, 4000 - REVEAL_LEAD_MS)).toBe(2);
  });

  test("shows every line at the end and nothing for no lines", () => {
    expect(visibleLinesAt(starts, 60000)).toBe(3);
    expect(visibleLinesAt([], 500)).toBe(0);
  });
});

describe("shouldReveal", () => {
  test("only when the ayah needs the minimum number of lines or more", () => {
    expect(REVEAL_MIN_LINES).toBe(3);
    expect(shouldReveal(["a", "b"])).toBe(false);
    expect(shouldReveal(["a", "b", "c"])).toBe(true);
  });
});

describe("planAyahLines", () => {
  const SHORT = "بسم الله الرحمن الرحيم";
  const LONG = Array.from({ length: 40 }, () => "كلمة").join(" ");

  test("shows a short ayah whole, in large letters", () => {
    expect(shouldReveal(planAyahLines({ ratio: "9:16", fontId: "amiri-quran", text: SHORT, number: 1 }))).toBe(false);
  });

  test("splits a long ayah into several lines that end with the ayah marker", () => {
    const lines = planAyahLines({ ratio: "9:16", fontId: "amiri-quran", text: LONG, number: 7 });
    expect(lines.length).toBeGreaterThan(2);
    expect(lines.join(" ")).toContain("٧");
  });
});
