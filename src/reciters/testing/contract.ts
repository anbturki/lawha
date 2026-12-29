import { describe, expect, test } from "bun:test";
import type { AyahRange } from "@/domain/range";
import type { ReciterSource } from "../port";

type ContractCase = {
  createSource: () => ReciterSource;
  knownReciterId: string;
  range: AyahRange;
};

export function runReciterSourceContract(name: string, contract: ContractCase): void {
  const { createSource, knownReciterId, range } = contract;

  describe(`ReciterSource contract: ${name}`, () => {
    test("lists reciters with names", async () => {
      const reciters = await createSource().listReciters();
      expect(reciters.length).toBeGreaterThan(0);
      for (const reciter of reciters) {
        expect(reciter.name.length).toBeGreaterThan(0);
        expect(reciter.nameArabic.length).toBeGreaterThan(0);
      }
    });

    test("lists the known reciter", async () => {
      const reciters = await createSource().listReciters();
      expect(reciters.map((reciter) => reciter.id)).toContain(knownReciterId);
    });

    test("returns one audio file per ayah in order", async () => {
      const audio = await createSource().getAudio(knownReciterId, range);
      const expectedKeys = Array.from({ length: range.to - range.from + 1 }, (_, index) => `${range.surah}:${range.from + index}`);
      expect(audio.map((file) => file.key)).toEqual(expectedKeys);
      for (const file of audio) {
        expect(file.url.startsWith("https://")).toBe(true);
        expect(file.url.endsWith(".mp3")).toBe(true);
      }
    });

    test("rejects an unknown reciter", async () => {
      await expect(createSource().getAudio("no-such-reciter", range)).rejects.toThrow();
    });
  });
}
