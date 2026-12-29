import { execFile } from "node:child_process";
import { join } from "node:path";
import { z } from "zod";
import { getSettings } from "../settings";

const FFMPEG_BIN = "ffmpeg";
const FFPROBE_BIN = "ffprobe";
const DEFAULT_TIMEOUT_MS = 600_000;
const MAX_BUFFER_BYTES = 16 * 1024 * 1024;
const DECODE_RATE = "48000";
const DECODE_CHANNELS = "2";
const GLOBAL_ARGS = ["-nostdin", "-hide_banner", "-v", "error", "-y"];

export class FfmpegError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FfmpegError";
  }
}

export class FfmpegMissingError extends Error {
  constructor() {
    super("Video needs ffmpeg, which was not found. Run `npx @aliturki/lawha setup` to see how to install it.");
    this.name = "FfmpegMissingError";
  }
}

const audioProbeSchema = z.object({
  streams: z.array(z.object({ duration_ts: z.number().positive(), sample_rate: z.coerce.number().positive() })).min(1),
});

function run(binary: string, args: string[], timeoutMs: number, signal?: AbortSignal): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    execFile(join(getSettings().ffmpegFolder, binary), args, { encoding: "buffer", timeout: timeoutMs, maxBuffer: MAX_BUFFER_BYTES, signal }, (error, stdout, stderr) => {
      if (error === null) {
        resolve(stdout);
        return;
      }
      if (error.code === "ENOENT") {
        reject(new FfmpegMissingError());
        return;
      }
      reject(new FfmpegError(`${binary} failed: ${stderr.toString("utf8").slice(0, 500) || error.message}`));
    });
  });
}

export async function runFfmpeg(args: string[], signal?: AbortSignal): Promise<void> {
  await run(FFMPEG_BIN, args, DEFAULT_TIMEOUT_MS, signal);
}

export function buildDecodeArgs(input: string, output: string): string[] {
  return [...GLOBAL_ARGS, "-protocol_whitelist", "file", "-i", input, "-vn", "-ac", DECODE_CHANNELS, "-ar", DECODE_RATE, "-c:a", "pcm_s16le", output];
}

export async function probeAudioSeconds(file: string, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<number> {
  const args = ["-v", "error", "-select_streams", "a:0", "-show_entries", "stream=duration_ts,sample_rate", "-of", "json", file];
  const stdout = await run(FFPROBE_BIN, args, timeoutMs);
  const [stream] = audioProbeSchema.parse(JSON.parse(stdout.toString("utf8"))).streams;
  if (stream === undefined) throw new FfmpegError("ffprobe returned no audio stream");
  return stream.duration_ts / stream.sample_rate;
}

export async function isFfmpegAvailable(): Promise<boolean> {
  try {
    await run(FFMPEG_BIN, ["-version"], 10_000);
    await run(FFPROBE_BIN, ["-version"], 10_000);
    return true;
  } catch {
    return false;
  }
}
