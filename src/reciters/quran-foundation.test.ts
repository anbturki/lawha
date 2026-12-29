import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { QfClient } from "@/server/qf-client";
import { QfError } from "@/server/qf-client";
import { AUDIO_HOST, reciterArabicName } from "./constants";
import { createQuranFoundationReciterSource } from "./quran-foundation";
import { runReciterSourceContract } from "./testing/contract";

const FIXTURES = join(import.meta.dir, "testing", "fixtures");

function fixture(name: string): unknown {
  return JSON.parse(readFileSync(join(FIXTURES, name), "utf8"));
}

const RESPONSES: Record<string, unknown> = {
  "/resources/recitations?language=en": fixture("recitations.json"),
  "/verses/by_key/18:19?audio=7&words=true&word_fields=text_uthmani": fixture("by-key-7-18-19.json"),
  "/verses/by_key/18:20?audio=7&words=true&word_fields=text_uthmani": fixture("by-key-7-18-20.json"),
  "/verses/by_key/18:19?audio=6&words=true&word_fields=text_uthmani": fixture("by-key-6-18-19.json"),
  "/verses/by_key/18:20?audio=6&words=true&word_fields=text_uthmani": fixture("by-key-6-18-20.json"),
};

const fakeClient: QfClient = {
  async get(path: string): Promise<unknown> {
    const body = RESPONSES[path];
    if (body === undefined) throw new QfError(`no fixture for ${path}`, 404);
    return body;
  },
};

const RANGE = { surah: 18, from: 19, to: 20 };

function createSource() {
  return createQuranFoundationReciterSource(fakeClient);
}

runReciterSourceContract("quran foundation", { createSource, knownReciterId: "7", range: RANGE });

describe("quran foundation reciter source", () => {
  test("lists exactly the 12 ayah-by-ayah reciters with style in the name", async () => {
    const reciters = await createSource().listReciters();
    expect(reciters).toHaveLength(12);
    expect(reciters.find((reciter) => reciter.id === "2")?.name).toBe("Reciter 2 (Murattal)");
    expect(reciters.find((reciter) => reciter.id === "7")?.nameArabic).toBe("مشاري راشد العفاسي");
  });

  test("resolves a relative audio path against the audio host", async () => {
    const [first] = await createSource().getAudio("7", RANGE);
    expect(first?.url).toBe(`${AUDIO_HOST}/first/018019.mp3`);
  });

  test("resolves a protocol-relative audio path to https", async () => {
    const [first] = await createSource().getAudio("6", RANGE);
    expect(first?.url).toBe("https://audio.example.test/second/018019.mp3");
  });
});

describe("word segments", () => {
  test("returns one segment per spoken word with its position and times", async () => {
    const [first] = await createSource().getAudio("7", RANGE);
    expect(first?.segments).toHaveLength(4);
    expect(first?.segments[0]).toEqual({ position: 1, startMs: 100, endMs: 1090 });
    expect(first?.segments.at(-1)?.position).toBe(4);
  });

  test("returns the words the source counted, without the verse number", async () => {
    const [first] = await createSource().getAudio("7", RANGE);
    expect(first?.words).toEqual(["one", "two", "three", "four"]);
  });

  test("reads times that the source sends as text", async () => {
    const [first] = await createSource().getAudio("6", RANGE);
    expect(first?.segments[0]).toEqual({ position: 1, startMs: 200, endMs: 1290 });
  });

  test("returns the segments of the other ayah too", async () => {
    const audio = await createSource().getAudio("6", RANGE);
    expect(audio[1]?.segments).toHaveLength(3);
  });

  test("returns no segments when the source sends none", async () => {
    const client: QfClient = {
      async get(): Promise<unknown> {
        const body = { verse: { audio: { url: "first/018019.mp3" } } };
        return body;
      },
    };
    const [only] = await createQuranFoundationReciterSource(client).getAudio("7", { surah: 18, from: 19, to: 19 });
    expect(only?.segments).toEqual([]);
  });
});

describe("audio lookup", () => {
  test("asks only for the ayah files, not the reciter list", async () => {
    const paths: string[] = [];
    const recording: QfClient = {
      async get(path: string): Promise<unknown> {
        paths.push(path);
        return fakeClient.get(path);
      },
    };
    await createQuranFoundationReciterSource(recording).getAudio("7", RANGE);
    expect(paths.sort()).toEqual(["/verses/by_key/18:19?audio=7&words=true&word_fields=text_uthmani", "/verses/by_key/18:20?audio=7&words=true&word_fields=text_uthmani"]);
  });

  test("rejects an id that could change the request path before sending anything", async () => {
    const paths: string[] = [];
    const recording: QfClient = {
      async get(path: string): Promise<unknown> {
        paths.push(path);
        return fakeClient.get(path);
      },
    };
    await expect(createQuranFoundationReciterSource(recording).getAudio("7/../../x", RANGE)).rejects.toThrow();
    expect(paths).toEqual([]);
  });
});

describe("unmapped reciters", () => {
  test("are left out of the list instead of breaking it", async () => {
    const client: QfClient = {
      async get(): Promise<unknown> {
        const body = {
          recitations: [
            { id: 7, reciter_name: "Mishari Rashid al-`Afasy", style: null },
            { id: 999, reciter_name: "Someone New", style: null },
          ],
        };
        return body;
      },
    };
    const reciters = await createQuranFoundationReciterSource(client).listReciters();
    expect(reciters.map((reciter) => reciter.id)).toEqual(["7"]);
  });
});

describe("reciterArabicName", () => {
  test("throws for a reciter id with no mapped Arabic name", () => {
    expect(() => reciterArabicName("999")).toThrow();
  });
});
