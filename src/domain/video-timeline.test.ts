import { describe, expect, test } from "bun:test";
import { ALL_TOGETHER, ONE_AT_A_TIME } from "./display-mode";
import { REVEAL_LEAD_MS, lineStartTimes, visibleLinesAt } from "./line-reveal";
import { FRAMES_PER_SECOND, frameStarts, planTimeline, stateAt, type TimelineAyah } from "./video-timeline";

const word = (position: number, startMs: number) => ({ position, startMs, endMs: startMs + 100 });
const MARK = "﴿١﴾";

const LONG: TimelineAyah = {
  key: "18:19",
  durationMs: 20000,
  lines: ["قال زيد", "قال عمرو", "قال بكر", `قال خالد ${MARK}`],
  segments: [1, 2, 3, 4, 5, 6, 7, 8].map((position) => word(position, position * 2000)),
};
const SHORT: TimelineAyah = { key: "18:20", durationMs: 6000, lines: [`قال زيد ${MARK}`], segments: [word(1, 300), word(2, 2500)] };
const GAP = 400;

describe("planTimeline, one at a time", () => {
  const timeline = planTimeline({ ayahs: [LONG, SHORT], mode: ONE_AT_A_TIME, gapMs: GAP });

  test("places each ayah audio after the previous one plus the gap", () => {
    expect(timeline.audioStartsMs).toEqual([0, 20000 + GAP]);
    expect(timeline.totalMs).toBe(20000 + GAP + 6000);
  });

  test("starts with the first line of the first ayah and reveals the others ahead of the voice", () => {
    expect(timeline.states[0]).toMatchObject({ startMs: 0, ayahKey: "18:19", visibleLines: 1 });
    const starts = lineStartTimes(LONG.lines, LONG.segments);
    const second = timeline.states.find((state) => state.ayahKey === "18:19" && state.visibleLines === 2);
    expect(second?.startMs).toBe(Math.max(0, (starts[1] ?? 0) - REVEAL_LEAD_MS));
  });

  test("shows a short ayah as one state with all its lines", () => {
    const shortStates = timeline.states.filter((state) => state.ayahKey === "18:20");
    expect(shortStates).toEqual([{ startMs: 20000 + GAP, ayahKey: "18:20", visibleLines: 1 }]);
  });

  test("matches visibleLinesAt at every frame while the ayah is active", () => {
    const starts = lineStartTimes(LONG.lines, LONG.segments);
    const frameMs = 1000 / FRAMES_PER_SECOND;
    for (let t = 0; t < 20000 + GAP; t += frameMs) {
      const state = stateAt(timeline, t);
      expect(state.ayahKey).toBe("18:19");
      expect(state.visibleLines).toBe(visibleLinesAt(starts, Math.min(t, 20000)));
    }
  });

  test("holds the finished ayah during the gap, then switches", () => {
    expect(stateAt(timeline, 20000 + GAP - 1)).toMatchObject({ ayahKey: "18:19", visibleLines: 4 });
    expect(stateAt(timeline, 20000 + GAP)).toMatchObject({ ayahKey: "18:20" });
  });

  test("holds the last state to the end", () => {
    expect(stateAt(timeline, timeline.totalMs + 5000)).toMatchObject({ ayahKey: "18:20" });
  });

  test("never has two states at the same time or out of order", () => {
    const times = timeline.states.map((state) => state.startMs);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(new Set(times).size).toBe(times.length);
  });
});

describe("planTimeline, all together", () => {
  const timeline = planTimeline({ ayahs: [LONG, SHORT], mode: ALL_TOGETHER, gapMs: GAP });

  test("has one state per ayah naming the ayah being recited", () => {
    expect(timeline.states).toEqual([
      { startMs: 0, ayahKey: "18:19", visibleLines: 0 },
      { startMs: 20000 + GAP, ayahKey: "18:20", visibleLines: 0 },
    ]);
  });
});

describe("planTimeline, edge cases", () => {
  test("is empty for no ayahs", () => {
    expect(planTimeline({ ayahs: [], mode: ONE_AT_A_TIME, gapMs: GAP })).toEqual({ states: [], audioStartsMs: [], totalMs: 0 });
  });

  test("a single ayah has no trailing gap", () => {
    expect(planTimeline({ ayahs: [SHORT], mode: ONE_AT_A_TIME, gapMs: GAP }).totalMs).toBe(6000);
  });
});

describe("frameStarts", () => {
  test("rounds each state start to the frame grid and keeps them strictly increasing", () => {
    const timeline = planTimeline({ ayahs: [LONG, SHORT], mode: ONE_AT_A_TIME, gapMs: GAP });
    const frames = frameStarts(timeline);
    expect(frames[0]).toBe(0);
    for (let index = 1; index < frames.length; index += 1) {
      expect(frames[index]).toBeGreaterThan(frames[index - 1] ?? 0);
    }
    expect(frames[frames.length - 1]).toBeLessThan(Math.ceil((timeline.totalMs / 1000) * FRAMES_PER_SECOND));
  });
});
