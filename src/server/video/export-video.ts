import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fadeDurationMs } from "@/domain/audio-fade";
import { fitFontSize } from "@/domain/card-layout";
import { OUTPUT_SIZES } from "@/domain/constants";
import { ALL_TOGETHER, type DisplayMode } from "@/domain/display-mode";
import { planAyahLines } from "@/domain/line-reveal";
import { FRAMES_PER_SECOND, VIDEO_GAP_MS, LINE_FADE_MS, frameStarts, planTimeline, type TimelineAyah } from "@/domain/video-timeline";
import type { Ayah } from "@/quran/store";
import type { AyahAudio } from "@/reciters/port";
import { launchBrowser } from "../browser";
import { captureCard } from "../export-photo";
import type { RenderRequest } from "../render-request";
import { getPaths, getSettings } from "../settings";
import { fetchAudio } from "./audio-fetch";
import { buildComposeArgs, buildComposeGraph } from "./compose-args";
import { buildDecodeArgs, probeAudioSeconds, runFfmpeg } from "./ffmpeg";
import { stateRenderRequests } from "./state-requests";

const AUDIO_MAX_BYTES = 25 * 1024 * 1024;
const AUDIO_TIMEOUT_MS = 30_000;
const MS_PER_SECOND = 1000;

export class VideoTooLongError extends Error {
  constructor(maxSeconds: number) {
    super(`The video would be longer than ${maxSeconds} seconds. Pick fewer verses, or raise the limit with \`npx lawha setup\`.`);
    this.name = "VideoTooLongError";
  }
}

type VideoInput = { request: RenderRequest; display: DisplayMode; ayahs: Ayah[]; audio: AyahAudio[]; signal: AbortSignal };

function assertEveryStateFits(input: VideoInput) {
  const groups = input.display === ALL_TOGETHER ? [input.ayahs] : input.ayahs.map((ayah) => [ayah]);
  for (const group of groups) {
    fitFontSize({ ratio: input.request.ratio, fontId: input.request.fontId, verses: group, hasReciter: true });
  }
}

async function prepareAudio(dir: string, { audio, signal }: VideoInput): Promise<{ wavs: string[]; durationsMs: number[] }> {
  const wavs: string[] = [];
  for (const [index, file] of audio.entries()) {
    signal.throwIfAborted();
    const bytes = await fetchAudio(file.url, { fetch, maxBytes: AUDIO_MAX_BYTES, timeoutMs: AUDIO_TIMEOUT_MS });
    const mp3 = join(dir, `ayah-${index}.mp3`);
    const wav = join(dir, `ayah-${index}.wav`);
    await writeFile(mp3, bytes);
    await runFfmpeg(buildDecodeArgs(mp3, wav), signal);
    wavs.push(wav);
  }
  const durations = await Promise.all(wavs.map((wav) => probeAudioSeconds(wav)));
  return { wavs, durationsMs: durations.map((seconds) => seconds * MS_PER_SECOND) };
}

function timelineAyahs(input: VideoInput, durationsMs: number[]): TimelineAyah[] {
  return input.ayahs.map((ayah, index) => ({
    key: ayah.key,
    durationMs: durationsMs[index] ?? 0,
    lines: planAyahLines({ ratio: input.request.ratio, fontId: input.request.fontId, text: ayah.textUthmani, number: ayah.number }),
    segments: input.audio[index]?.segments ?? [],
  }));
}

async function captureStates(input: VideoInput, dir: string, requests: RenderRequest[]): Promise<string[]> {
  const { browser } = await launchBrowser(getSettings().browser);
  try {
    const page = await browser.newPage({ viewport: OUTPUT_SIZES[input.request.ratio], deviceScaleFactor: 1 });
    const files: string[] = [];
    for (const [index, request] of requests.entries()) {
      input.signal.throwIfAborted();
      const file = join(dir, `state-${String(index).padStart(3, "0")}.png`);
      await writeFile(file, await captureCard(page, request));
      files.push(file);
    }
    return files;
  } finally {
    await browser.close();
  }
}

export async function exportVideo(input: VideoInput): Promise<Uint8Array> {
  if (input.ayahs.length === 0 || input.ayahs.length !== input.audio.length) throw new RangeError("Ayahs and audio do not match");
  assertEveryStateFits(input);
  const { work } = getPaths();
  await mkdir(work, { recursive: true, mode: 0o700 });
  const dir = await mkdtemp(join(work, "video-"));
  try {
    const { wavs, durationsMs } = await prepareAudio(dir, input);
    const timeline = planTimeline({ ayahs: timelineAyahs(input, durationsMs), mode: input.display, gapMs: VIDEO_GAP_MS });
    const { maxVideoSeconds } = getSettings();
    if (timeline.totalMs > maxVideoSeconds * MS_PER_SECOND) throw new VideoTooLongError(maxVideoSeconds);
    const statePngs = await captureStates(input, dir, stateRenderRequests(input.request, timeline, input.display));
    const lastDurationMs = durationsMs[durationsMs.length - 1] ?? 0;
    const compose = {
      statePngs,
      stateStartFrames: frameStarts(timeline),
      totalFrames: Math.ceil((timeline.totalMs / MS_PER_SECOND) * FRAMES_PER_SECOND),
      audioWavs: wavs,
      gapSeconds: VIDEO_GAP_MS / MS_PER_SECOND,
      fadeOutSeconds: fadeDurationMs(lastDurationMs) / MS_PER_SECOND,
      lineFadeSeconds: LINE_FADE_MS / MS_PER_SECOND,
      graphFile: join(dir, "graph.txt"),
      outFile: join(dir, "out.mp4"),
    };
    await writeFile(compose.graphFile, buildComposeGraph(compose));
    await runFfmpeg(buildComposeArgs(compose), input.signal);
    return new Uint8Array(await readFile(compose.outFile));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
