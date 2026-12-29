import { ALL_TOGETHER, type DisplayMode } from "./display-mode";
import { REVEAL_LEAD_MS, lineStartTimes, shouldReveal, visibleLinesAt } from "./line-reveal";
import type { WordSegment } from "./word-segment";

export const FRAMES_PER_SECOND = 30;
export const VIDEO_GAP_MS = 400;
export const LINE_FADE_MS = 500;
const MS_PER_SECOND = 1000;

export type TimelineAyah = { key: string; durationMs: number; lines: string[]; segments: WordSegment[] };
export type TimelineState = { startMs: number; ayahKey: string; visibleLines: number };
export type Timeline = { states: TimelineState[]; audioStartsMs: number[]; totalMs: number };

type PlanInput = { ayahs: TimelineAyah[]; mode: DisplayMode; gapMs: number };

function revealStates(ayah: TimelineAyah, offsetMs: number): TimelineState[] {
  if (!shouldReveal(ayah.lines)) return [{ startMs: offsetMs, ayahKey: ayah.key, visibleLines: ayah.lines.length }];
  const starts = lineStartTimes(ayah.lines, ayah.segments);
  const changes = starts.map((start) => Math.max(0, start - REVEAL_LEAD_MS));
  const states: TimelineState[] = [];
  for (const change of [0, ...changes]) {
    const visibleLines = visibleLinesAt(starts, change);
    const previous = states[states.length - 1];
    if (previous !== undefined && previous.visibleLines === visibleLines) continue;
    states.push({ startMs: offsetMs + change, ayahKey: ayah.key, visibleLines });
  }
  return states;
}

function dedupeSameStart(states: TimelineState[]): TimelineState[] {
  return states.filter((state, index) => states[index + 1]?.startMs !== state.startMs);
}

export function planTimeline(input: PlanInput): Timeline {
  const audioStartsMs: number[] = [];
  const states: TimelineState[] = [];
  let offsetMs = 0;
  for (const [index, ayah] of input.ayahs.entries()) {
    audioStartsMs.push(offsetMs);
    if (input.mode === ALL_TOGETHER) states.push({ startMs: offsetMs, ayahKey: ayah.key, visibleLines: 0 });
    else states.push(...revealStates(ayah, offsetMs));
    const isLast = index === input.ayahs.length - 1;
    offsetMs += ayah.durationMs + (isLast ? 0 : input.gapMs);
  }
  return { states: dedupeSameStart(states), audioStartsMs, totalMs: input.ayahs.length === 0 ? 0 : offsetMs };
}

export function stateAt(timeline: Timeline, timeMs: number): TimelineState {
  let current = timeline.states[0];
  for (const state of timeline.states) {
    if (state.startMs > timeMs) break;
    current = state;
  }
  if (current === undefined) throw new RangeError("The timeline has no states");
  return current;
}

export function frameStarts(timeline: Timeline): number[] {
  const frames: number[] = [];
  for (const state of timeline.states) {
    const frame = Math.round((state.startMs / MS_PER_SECOND) * FRAMES_PER_SECOND);
    const previous = frames[frames.length - 1];
    frames.push(previous === undefined ? frame : Math.max(frame, previous + 1));
  }
  return frames;
}
