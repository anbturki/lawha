import { useEffect, useState } from "react";
import { z } from "zod";
import type { AyahRange } from "@/domain/range";
import type { Ayah } from "@/quran/store";

const ayahsResponseSchema = z.object({
  ayahs: z.array(
    z.object({
      surah: z.number(),
      number: z.number(),
      key: z.string(),
      textUthmani: z.string(),
      page: z.number(),
      juz: z.number(),
      bismillah: z.string().optional(),
    }),
  ),
});

type Verses = { ayahs: Ayah[]; hasFailed: boolean };

export function useVerses({ surah, from, to }: AyahRange): Verses {
  const [verses, setVerses] = useState<Verses>({ ayahs: [], hasFailed: false });

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ surah: String(surah), from: String(from), to: String(to) });
    fetch(`/api/ayahs?${query}`, { signal: controller.signal })
      .then((response) => response.json())
      .then((body) => setVerses({ ayahs: ayahsResponseSchema.parse(body).ayahs, hasFailed: false }))
      .catch(() => {
        if (!controller.signal.aborted) setVerses({ ayahs: [], hasFailed: true });
      });
    return () => controller.abort();
  }, [surah, from, to]);

  return verses;
}
