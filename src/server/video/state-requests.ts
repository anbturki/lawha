import { ALL_TOGETHER, type DisplayMode } from "@/domain/display-mode";
import type { Timeline } from "@/domain/video-timeline";
import type { RenderRequest } from "../render-request";

const KEY_SEPARATOR = ":";

function ayahNumberOf(key: string): number {
  const number = Number(key.split(KEY_SEPARATOR)[1]);
  if (!Number.isInteger(number) || number < 1) throw new RangeError(`Not an ayah key: ${key}`);
  return number;
}

export function stateRenderRequests(base: RenderRequest, timeline: Timeline, mode: DisplayMode): RenderRequest[] {
  return timeline.states.map((state) => {
    const number = ayahNumberOf(state.ayahKey);
    if (mode === ALL_TOGETHER) return { ...base, activeNumber: number };
    return { ...base, ayahNumber: number, visibleLines: state.visibleLines };
  });
}
