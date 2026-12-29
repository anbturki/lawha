import { describe, expect, test } from "bun:test";
import { DISPLAY_MODES, fitGroups, visibleAyahs } from "./display-mode";

type Item = { key: string };
const AYAHS: Item[] = [{ key: "18:19" }, { key: "18:20" }, { key: "18:21" }];

describe("visibleAyahs", () => {
  test("shows every ayah when shown together", () => {
    expect(visibleAyahs(AYAHS, "together", "18:20")).toEqual(AYAHS);
  });

  test("shows only the recited ayah when shown one at a time", () => {
    expect(visibleAyahs(AYAHS, "single", "18:20")).toEqual([AYAHS[1]]);
  });

  test("shows the first ayah when nothing is playing", () => {
    expect(visibleAyahs(AYAHS, "single", null)).toEqual([AYAHS[0]]);
  });

  test("falls back to the first ayah for an unknown key", () => {
    expect(visibleAyahs(AYAHS, "single", "99:1")).toEqual([AYAHS[0]]);
  });

  test("shows nothing for an empty range", () => {
    expect(visibleAyahs([], "single", null)).toEqual([]);
  });
});

describe("fitGroups", () => {
  test("is one group when together and one group per ayah when single", () => {
    expect(fitGroups(AYAHS, "together")).toEqual([AYAHS]);
    expect(fitGroups(AYAHS, "single")).toEqual([[AYAHS[0]], [AYAHS[1]], [AYAHS[2]]]);
  });

  test("lists both modes", () => {
    expect(DISPLAY_MODES).toEqual(["together", "single"]);
  });
});
