import { describe, expect, test } from "bun:test";
import type { QuranStore } from "../store";

const KAHF = 18;
const KAHF_VERSES = 110;
const KAHF_PAGE_295_KEY = "18:19";
const MUSHAF_PAGE = 295;

export function runQuranStoreContract(name: string, createStore: () => Promise<QuranStore>): void {
  describe(`QuranStore contract: ${name}`, () => {
    test("lists 114 surahs in order", async () => {
      const store = await createStore();
      const surahs = await store.listSurahs();
      expect(surahs).toHaveLength(114);
      expect(surahs.map((surah) => surah.number)).toEqual(Array.from({ length: 114 }, (_, index) => index + 1));
    });

    test("returns a surah by number", async () => {
      const store = await createStore();
      const surah = await store.getSurah(KAHF);
      expect(surah.versesCount).toBe(KAHF_VERSES);
      expect(surah.nameArabic).toBe("الكهف");
    });

    test("returns exactly the requested ayahs in order", async () => {
      const store = await createStore();
      const ayahs = await store.getAyahs({ surah: KAHF, from: 19, to: 21 });
      expect(ayahs.map((ayah) => ayah.number)).toEqual([19, 20, 21]);
      expect(ayahs.every((ayah) => ayah.textUthmani.length > 0)).toBe(true);
    });

    test("carries page and juz for each ayah", async () => {
      const store = await createStore();
      const [ayah] = await store.getAyahs({ surah: KAHF, from: 19, to: 19 });
      expect(ayah?.page).toBe(MUSHAF_PAGE);
      expect(ayah?.juz).toBe(15);
    });

    test("returns every ayah on a mushaf page", async () => {
      const store = await createStore();
      const ayahs = await store.getPage(MUSHAF_PAGE);
      expect(ayahs.map((ayah) => ayah.key)).toContain(KAHF_PAGE_295_KEY);
      expect(ayahs.every((ayah) => ayah.page === MUSHAF_PAGE)).toBe(true);
    });

    test("rejects an unknown surah", async () => {
      const store = await createStore();
      await expect(store.getSurah(115)).rejects.toThrow();
      await expect(store.getAyahs({ surah: 0, from: 1, to: 1 })).rejects.toThrow();
    });

    test("rejects an ayah range beyond the surah", async () => {
      const store = await createStore();
      await expect(store.getAyahs({ surah: KAHF, from: 100, to: 200 })).rejects.toThrow();
    });
  });
}
