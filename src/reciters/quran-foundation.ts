import { z } from "zod";
import type { AyahRange } from "@/domain/range";
import type { WordSegment } from "@/domain/word-segment";
import type { QfClient } from "@/server/qf-client";
import { AUDIO_HOST, findReciterArabicName } from "./constants";
import type { AyahAudio, Reciter, ReciterSource } from "./port";

const RECITATIONS_PATH = "/resources/recitations?language=en";
const PROTOCOL_RELATIVE_PREFIX = "//";

const recitationsSchema = z.object({
  recitations: z.array(
    z.object({
      id: z.number().int(),
      reciter_name: z.string().min(1),
      style: z.string().nullable(),
    }),
  ),
});

const SEGMENT_FIELDS = 4;
const WORD = "word";

const byKeySchema = z.object({
  verse: z.object({
    audio: z.object({
      url: z.string().min(1),
      // Most reciters have numbers here, some have the same numbers written as text.
      segments: z.array(z.array(z.coerce.number())).default([]),
    }),
    words: z.array(z.object({ char_type_name: z.string(), text_uthmani: z.string().optional() })).default([]),
  }),
});

function toWordSegments(raw: number[][]): WordSegment[] {
  return raw.flatMap((fields) => {
    if (fields.length !== SEGMENT_FIELDS) return [];
    const [, position, startMs, endMs] = fields;
    if (position === undefined || startMs === undefined || endMs === undefined) return [];
    return [{ position, startMs, endMs }];
  });
}

function resolveAudioUrl(url: string): string {
  if (url.startsWith(PROTOCOL_RELATIVE_PREFIX)) return `https:${url}`;
  if (url.startsWith("https://")) return url;
  return `${AUDIO_HOST}/${url}`;
}

function displayName(name: string, style: string | null): string {
  return style === null ? name : `${name} (${style})`;
}

export function createQuranFoundationReciterSource(client: QfClient): ReciterSource {
  async function listReciters(): Promise<Reciter[]> {
    const parsed = recitationsSchema.parse(await client.get(RECITATIONS_PATH));
    return parsed.recitations.flatMap((recitation) => {
      const id = String(recitation.id);
      const nameArabic = findReciterArabicName(id);
      if (nameArabic === undefined) return [];
      return [{ id, name: displayName(recitation.reciter_name, recitation.style), nameArabic, style: recitation.style }];
    });
  }

  async function getAudioFile(reciterId: string, surah: number, ayah: number): Promise<AyahAudio> {
    const key = `${surah}:${ayah}`;
    const parsed = byKeySchema.parse(await client.get(`/verses/by_key/${key}?audio=${reciterId}&words=true&word_fields=text_uthmani`));
    const { url, segments } = parsed.verse.audio;
    const words = parsed.verse.words.filter((word) => word.char_type_name === WORD).map((word) => word.text_uthmani ?? "");
    return { key, url: resolveAudioUrl(url), words, segments: toWordSegments(segments) };
  }

  async function getAudio(reciterId: string, range: AyahRange): Promise<AyahAudio[]> {
    if (findReciterArabicName(reciterId) === undefined) throw new Error(`Unknown reciter ${reciterId}`);
    const ayahs = Array.from({ length: range.to - range.from + 1 }, (_, index) => range.from + index);
    return Promise.all(ayahs.map((ayah) => getAudioFile(reciterId, range.surah, ayah)));
  }

  return { kind: "quran-foundation", listReciters, getAudio };
}
