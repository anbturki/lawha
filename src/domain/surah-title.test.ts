import { describe, expect, test } from "bun:test";
import { surahTitle } from "./surah-title";

describe("surahTitle", () => {
  test("puts the word surah before the name", () => {
    expect(surahTitle("الكهف")).toBe("سورة الكهف");
  });
});
