import { describe, expect, test } from "bun:test";
import type { Ayah } from "@/quran/store";
import { buildPlainText } from "./plain-text";

function makeAyah(number: number, text: string): Ayah {
  return { surah: 18, number, key: `18:${number}`, textUthmani: text, page: 295, juz: 15 };
}

describe("buildPlainText", () => {
  test("numbers a single ayah and names the surah", () => {
    expect(buildPlainText([makeAyah(19, "النص")], "الكهف")).toBe("النص ﴿١٩﴾\n(الكهف 19)\ntanzil.net");
  });

  test("joins a range in order with a range reference", () => {
    const text = buildPlainText([makeAyah(19, "أ"), makeAyah(20, "ب")], "الكهف");
    expect(text).toBe("أ ﴿١٩﴾ ب ﴿٢٠﴾\n(الكهف 19-20)\ntanzil.net");
  });
});
