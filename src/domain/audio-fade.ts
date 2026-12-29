export const AUDIO_FADE_OUT_MS = 1500;

const MIN_AYAH_SHARE = 0.5;

export function fadeDurationMs(ayahDurationMs: number): number {
  if (!Number.isFinite(ayahDurationMs) || ayahDurationMs <= 0) return 0;
  return Math.min(AUDIO_FADE_OUT_MS, ayahDurationMs * MIN_AYAH_SHARE);
}

export function fadeOutGain(remainingMs: number, fadeMs: number): number {
  if (fadeMs <= 0) return 1;
  return Math.min(Math.max(remainingMs / fadeMs, 0), 1);
}
