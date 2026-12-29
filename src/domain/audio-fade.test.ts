import { describe, expect, test } from "bun:test";
import { AUDIO_FADE_OUT_MS, fadeDurationMs, fadeOutGain } from "./audio-fade";

describe("fadeDurationMs", () => {
  test("is the full fade for a normal ayah", () => {
    expect(fadeDurationMs(20000)).toBe(AUDIO_FADE_OUT_MS);
  });

  test("is at most half of a very short ayah", () => {
    expect(fadeDurationMs(1000)).toBe(500);
  });

  test("is zero for an unknown duration", () => {
    expect(fadeDurationMs(Number.NaN)).toBe(0);
    expect(fadeDurationMs(0)).toBe(0);
  });
});

describe("fadeOutGain", () => {
  const fade = 1500;

  test("is full volume before the fade starts", () => {
    expect(fadeOutGain(5000, fade)).toBe(1);
    expect(fadeOutGain(fade, fade)).toBe(1);
  });

  test("falls linearly to zero over the fade", () => {
    expect(fadeOutGain(750, fade)).toBeCloseTo(0.5);
    expect(fadeOutGain(300, fade)).toBeCloseTo(0.2);
  });

  test("is silent at and past the end", () => {
    expect(fadeOutGain(0, fade)).toBe(0);
    expect(fadeOutGain(-40, fade)).toBe(0);
  });

  test("stays at full volume when there is no fade", () => {
    expect(fadeOutGain(100, 0)).toBe(1);
  });
});
