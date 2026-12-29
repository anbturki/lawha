import { describe, expect, test } from "bun:test";
import { ALL_TOGETHER, ONE_AT_A_TIME } from "@/domain/display-mode";
import type { Timeline } from "@/domain/video-timeline";
import type { RenderRequest } from "../render-request";
import { stateRenderRequests } from "./state-requests";

const BASE: RenderRequest = {
  surah: 18,
  from: 19,
  to: 20,
  ratio: "9:16",
  reciterId: "7",
  backgroundId: "orpiment",
  dim: "Medium",
  showBrand: true,
  fontId: "amiri-quran",
};

const TIMELINE: Timeline = {
  states: [
    { startMs: 0, ayahKey: "18:19", visibleLines: 1 },
    { startMs: 4000, ayahKey: "18:19", visibleLines: 2 },
    { startMs: 20400, ayahKey: "18:20", visibleLines: 1 },
  ],
  audioStartsMs: [0, 20400],
  totalMs: 26400,
};

describe("stateRenderRequests", () => {
  test("one at a time asks for the ayah and its visible line count", () => {
    const requests = stateRenderRequests(BASE, TIMELINE, ONE_AT_A_TIME);
    expect(requests.map((request) => [request.ayahNumber, request.visibleLines])).toEqual([
      [19, 1],
      [19, 2],
      [20, 1],
    ]);
  });

  test("all together asks for every ayah with the recited one marked", () => {
    const together: Timeline = {
      states: [
        { startMs: 0, ayahKey: "18:19", visibleLines: 0 },
        { startMs: 20400, ayahKey: "18:20", visibleLines: 0 },
      ],
      audioStartsMs: [0, 20400],
      totalMs: 26400,
    };
    const requests = stateRenderRequests(BASE, together, ALL_TOGETHER);
    expect(requests.map((request) => [request.ayahNumber, request.activeNumber])).toEqual([
      [undefined, 19],
      [undefined, 20],
    ]);
  });

  test("keeps every other field of the base request", () => {
    for (const request of stateRenderRequests(BASE, TIMELINE, ONE_AT_A_TIME)) {
      expect(request).toMatchObject({ surah: 18, ratio: "9:16", reciterId: "7", fontId: "amiri-quran", showBrand: true });
    }
  });

  test("rejects an ayah key that is not surah:number", () => {
    const bad: Timeline = { states: [{ startMs: 0, ayahKey: "nonsense", visibleLines: 1 }], audioStartsMs: [0], totalMs: 1000 };
    expect(() => stateRenderRequests(BASE, bad, ONE_AT_A_TIME)).toThrow();
  });
});
