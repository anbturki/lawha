import type { AyahRange } from "@/domain/range";
import { alignSegments } from "@/domain/word-segment";
import type { Ayah } from "@/quran/store";
import type { AyahAudio } from "@/reciters/port";
import { loadAyahs } from "./data";
import { logger } from "./logger";
import { getReciterSource } from "./services";

export type Recitation = { ayahs: Ayah[]; audio: AyahAudio[] };

/** Our text with the audio of the same verses. Word times stay only where they fit our text. */
export async function loadRecitation(reciterId: string, range: AyahRange): Promise<Recitation> {
  const [ayahs, files] = await Promise.all([loadAyahs(range), getReciterSource().getAudio(reciterId, range)]);
  const audio = ayahs.map((ayah, index) => {
    const file = files[index];
    if (file === undefined || file.key !== ayah.key) throw new Error(`No audio for ${ayah.key}`);
    const segments = alignSegments(ayah.textUthmani, file.words, file.segments);
    if (segments.length === 0) logger.info({ key: ayah.key, reciterId }, "word times do not fit, the verse is shown whole");
    return { ...file, segments };
  });
  return { ayahs, audio };
}
