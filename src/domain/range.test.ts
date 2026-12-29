import { describe, expect, test } from "bun:test";
import { clampRange, isRangeAllowed, rangeLabel } from "./range";

const KAHF_VERSES = 110;
const MAX_VERSES = 20;

describe("clampRange", () => {
  test("keeps a valid range unchanged", () => {
    expect(clampRange({ surah: 18, from: 19, to: 21 }, KAHF_VERSES)).toEqual({ surah: 18, from: 19, to: 21 });
  });

  test("orders a reversed range", () => {
    expect(clampRange({ surah: 18, from: 25, to: 3 }, KAHF_VERSES)).toEqual({ surah: 18, from: 3, to: 25 });
  });

  test("clamps both ends into 1..versesCount", () => {
    expect(clampRange({ surah: 18, from: 0, to: 500 }, KAHF_VERSES)).toEqual({ surah: 18, from: 1, to: 110 });
  });

  test("keeps a single ayah at the surah end", () => {
    expect(clampRange({ surah: 18, from: 110, to: 999 }, KAHF_VERSES)).toEqual({ surah: 18, from: 110, to: 110 });
  });
});

describe("isRangeAllowed", () => {
  test("allows a range inside the surah", () => {
    expect(isRangeAllowed({ surah: 18, from: 19, to: 21 }, KAHF_VERSES, MAX_VERSES)).toBe(true);
  });

  test("rejects a reversed range", () => {
    expect(isRangeAllowed({ surah: 18, from: 5, to: 3 }, KAHF_VERSES, MAX_VERSES)).toBe(false);
  });

  test("rejects a range beyond the surah", () => {
    expect(isRangeAllowed({ surah: 18, from: 100, to: 111 }, KAHF_VERSES, MAX_VERSES)).toBe(false);
    expect(isRangeAllowed({ surah: 18, from: 0, to: 3 }, KAHF_VERSES, MAX_VERSES)).toBe(false);
  });

  test("rejects a range longer than the cap", () => {
    expect(isRangeAllowed({ surah: 18, from: 1, to: MAX_VERSES + 1 }, KAHF_VERSES, MAX_VERSES)).toBe(false);
    expect(isRangeAllowed({ surah: 18, from: 1, to: MAX_VERSES }, KAHF_VERSES, MAX_VERSES)).toBe(true);
  });
});

describe("rangeLabel", () => {
  test("labels a single ayah", () => {
    expect(rangeLabel({ surah: 18, from: 19, to: 19 })).toBe("Verse 19");
  });

  test("labels a range", () => {
    expect(rangeLabel({ surah: 18, from: 19, to: 21 })).toBe("Verses 19 to 21");
  });
});
