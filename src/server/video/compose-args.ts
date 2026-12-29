import { FRAMES_PER_SECOND } from "@/domain/video-timeline";

export type ComposeInput = {
  statePngs: string[];
  stateStartFrames: number[];
  totalFrames: number;
  audioWavs: string[];
  gapSeconds: number;
  fadeOutSeconds: number;
  lineFadeSeconds: number;
  graphFile: string;
  outFile: string;
};

const DECIMALS = 3;
const AUDIO_RATE = 48000;
const CRF = "18";
const AUDIO_BITRATE = "192k";
const GOP_FRAMES = String(FRAMES_PER_SECOND / 2);
const GLOBAL_ARGS = ["-nostdin", "-hide_banner", "-v", "error", "-y"];
const LOCAL_FILES_ONLY = ["-protocol_whitelist", "file"];

function seconds(value: number): string {
  return value.toFixed(DECIMALS);
}

function startSeconds(input: ComposeInput, index: number): number {
  return (input.stateStartFrames[index] ?? 0) / FRAMES_PER_SECOND;
}

function totalSeconds(input: ComposeInput): number {
  return input.totalFrames / FRAMES_PER_SECOND;
}

function fadeSeconds(input: ComposeInput, index: number): number {
  return Math.min(input.lineFadeSeconds, startSeconds(input, index) - startSeconds(input, index - 1));
}

function loopSeconds(input: ComposeInput, index: number): number {
  const last = input.statePngs.length - 1;
  if (index === last) return Math.max(totalSeconds(input) - startSeconds(input, index), index === 0 ? 0 : fadeSeconds(input, index));
  const nextFade = fadeSeconds(input, index + 1);
  return startSeconds(input, index + 1) - startSeconds(input, index) + nextFade;
}

function videoGraph(input: ComposeInput): string[] {
  const lines = input.statePngs.map(
    (_, index) => `[${index}:v]settb=1/${FRAMES_PER_SECOND},fps=${FRAMES_PER_SECOND},scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v${index}]`,
  );
  let previous = "v0";
  for (let index = 1; index < input.statePngs.length; index += 1) {
    const label = `x${index}`;
    lines.push(`[${previous}][v${index}]xfade=transition=fade:duration=${seconds(fadeSeconds(input, index))}:offset=${seconds(startSeconds(input, index))}[${label}]`);
    previous = label;
  }
  lines.push(`[${previous}]null[vout]`);
  return lines;
}

function audioGraph(input: ComposeInput): string[] {
  const first = input.statePngs.length;
  const count = input.audioWavs.length;
  const padded = input.audioWavs.map((_, index) => {
    const filter = index === count - 1 ? "anull" : `apad=pad_dur=${seconds(input.gapSeconds)}`;
    return `[${first + index}:a]${filter}[p${index}]`;
  });
  const labels = input.audioWavs.map((_, index) => `[p${index}]`).join("");
  const total = totalSeconds(input);
  const fadeStart = Math.max(total - input.fadeOutSeconds, 0);
  padded.push(`${labels}concat=n=${count}:v=0:a=1,afade=t=out:st=${seconds(fadeStart)}:d=${seconds(input.fadeOutSeconds)},apad=whole_dur=${seconds(total)}[aout]`);
  return padded;
}

export function buildComposeGraph(input: ComposeInput): string {
  return [...videoGraph(input), ...audioGraph(input)].join(";\n");
}

export function buildComposeArgs(input: ComposeInput): string[] {
  const stateInputs = input.statePngs.flatMap((png, index) => [
    "-loop", "1", "-framerate", String(FRAMES_PER_SECOND), "-t", seconds(loopSeconds(input, index)), ...LOCAL_FILES_ONLY, "-i", png,
  ]);
  const audioInputs = input.audioWavs.flatMap((wav) => [...LOCAL_FILES_ONLY, "-i", wav]);
  return [
    ...GLOBAL_ARGS,
    ...stateInputs,
    ...audioInputs,
    "-/filter_complex", input.graphFile,
    "-map", "[vout]", "-map", "[aout]",
    "-c:v", "libx264", "-preset", "medium", "-tune", "stillimage", "-crf", CRF, "-profile:v", "high", "-pix_fmt", "yuv420p",
    "-g", GOP_FRAMES, "-bf", "2", "-r", String(FRAMES_PER_SECOND),
    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
    "-c:a", "aac", "-b:a", AUDIO_BITRATE, "-ar", String(AUDIO_RATE), "-ac", "2",
    "-movflags", "+faststart",
    "-t", seconds(totalSeconds(input)),
    input.outFile,
  ];
}
