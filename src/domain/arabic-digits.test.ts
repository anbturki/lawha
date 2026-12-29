import { describe, expect, test } from "bun:test";
import { toArabicDigits } from "./arabic-digits";

describe("toArabicDigits", () => {
  test("converts every digit", () => {
    expect(toArabicDigits(1234567890)).toBe("١٢٣٤٥٦٧٨٩٠");
  });

  test("converts a page number", () => {
    expect(toArabicDigits(295)).toBe("٢٩٥");
  });
});
