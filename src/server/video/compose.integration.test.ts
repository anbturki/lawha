import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { execFileSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writeFileSync } from "node:fs";
import { buildComposeArgs, buildComposeGraph, type ComposeInput } from "./compose-args";
import { buildDecodeArgs, isFfmpegAvailable, probeAudioSeconds, runFfmpeg } from "./ffmpeg";

const available = await isFfmpegAvailable();
const WIDTH = 270;
const HEIGHT = 480;
const COLOURS = ["red", "green", "blue"] as const;
const TONE_SECONDS = [2, 1.5] as const;
const GAP_SECONDS = 0.4;
const FRAMES = 30;

let dir = "";
let outFile = "";
let totalSeconds = 0;

function sampleColour(atSeconds: number): number[] {
  const raw = execFileSync(
    "ffmpeg",
    ["-nostdin", "-v", "error", "-ss", String(atSeconds), "-i", outFile, "-frames:v", "1", "-vf", "scale=1:1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
    { encoding: "buffer" },
  );
  return [raw[0] ?? 0, raw[1] ?? 0, raw[2] ?? 0];
}

function rmsAround(startSeconds: number, lengthSeconds: number): number {
  const raw = execFileSync(
    "ffmpeg",
    ["-nostdin", "-v", "error", "-ss", String(startSeconds), "-t", String(lengthSeconds), "-i", outFile, "-vn", "-ac", "1", "-f", "s16le", "-"],
    { encoding: "buffer", maxBuffer: 16 * 1024 * 1024 },
  );
  let sum = 0;
  const count = Math.floor(raw.length / 2);
  for (let index = 0; index < count; index += 1) sum += raw.readInt16LE(index * 2) ** 2;
  return Math.sqrt(sum / Math.max(count, 1));
}

function probeJson(): { streams: { codec_name: string; profile?: string; pix_fmt?: string; avg_frame_rate?: string; sample_rate?: string; channels?: number }[]; format: { duration: string } } {
  const out = execFileSync("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", outFile], { encoding: "utf8" });
  return JSON.parse(out);
}

describe.skipIf(!available)("compose with real ffmpeg", () => {
  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), "fq-compose-"));
    const pngs = COLOURS.map((colour, index) => join(dir, `state-${index}.png`));
    for (const [index, colour] of COLOURS.entries()) {
      await runFfmpeg(["-nostdin", "-v", "error", "-y", "-f", "lavfi", "-i", `color=c=${colour}:s=${WIDTH}x${HEIGHT}`, "-frames:v", "1", pngs[index] ?? ""]);
    }
    const wavs: string[] = [];
    for (const [index, length] of TONE_SECONDS.entries()) {
      const mp3 = join(dir, `ayah-${index}.mp3`);
      await runFfmpeg(["-nostdin", "-v", "error", "-y", "-f", "lavfi", "-i", `sine=frequency=440:duration=${length}`, "-c:a", "libmp3lame", mp3]);
      const wav = join(dir, `ayah-${index}.wav`);
      await runFfmpeg(buildDecodeArgs(mp3, wav));
      wavs.push(wav);
    }
    const durations = await Promise.all(wavs.map((wav) => probeAudioSeconds(wav)));
    totalSeconds = durations.reduce((sum, value) => sum + value, 0) + GAP_SECONDS;
    const totalFrames = Math.ceil(totalSeconds * FRAMES);
    const input: ComposeInput = {
      statePngs: pngs,
      stateStartFrames: [0, 30, Math.round((durations[0] ?? 0) * FRAMES + GAP_SECONDS * FRAMES)],
      totalFrames,
      audioWavs: wavs,
      gapSeconds: GAP_SECONDS,
      fadeOutSeconds: 0.5,
      lineFadeSeconds: 0.3,
      graphFile: join(dir, "graph.txt"),
      outFile: join(dir, "out.mp4"),
    };
    writeFileSync(input.graphFile, buildComposeGraph(input));
    outFile = input.outFile;
    await runFfmpeg(buildComposeArgs(input));
  });

  afterAll(async () => {
    if (dir !== "") await rm(dir, { recursive: true, force: true });
  });

  test("writes H.264 High yuv420p at 30 fps and AAC 48 kHz stereo", () => {
    const probe = probeJson();
    const video = probe.streams.find((stream) => stream.codec_name === "h264");
    const audio = probe.streams.find((stream) => stream.codec_name === "aac");
    expect(video).toMatchObject({ profile: "High", pix_fmt: "yuv420p", avg_frame_rate: "30/1" });
    expect(audio).toMatchObject({ sample_rate: "48000", channels: 2 });
  });

  test("lasts the planned time within two frames", () => {
    expect(Math.abs(Number(probeJson().format.duration) - totalSeconds)).toBeLessThan(2 / FRAMES);
  });

  test("shows each state at its planned time", () => {
    const [r1, g1, b1] = sampleColour(0.2);
    expect(r1).toBeGreaterThan(180);
    expect(g1).toBeLessThan(70);
    expect(b1).toBeLessThan(70);
    const [r2, g2] = sampleColour(1.6);
    expect(g2).toBeGreaterThan(100);
    expect(r2).toBeLessThan(60);
    const [, , b3] = sampleColour(totalSeconds - 0.3);
    expect(b3).toBeGreaterThan(150);
  });

  test("fades the audio out over the final stretch", () => {
    const steady = rmsAround(0.5, 0.3);
    const fading = rmsAround(totalSeconds - 0.12, 0.1);
    expect(steady).toBeGreaterThan(1000);
    expect(fading).toBeLessThan(steady * 0.45);
  });
});
