export const DISPLAY_MODES = ["together", "single"] as const;
export type DisplayMode = (typeof DISPLAY_MODES)[number];

export const ALL_TOGETHER: DisplayMode = DISPLAY_MODES[0];
export const ONE_AT_A_TIME: DisplayMode = DISPLAY_MODES[1];

export const DISPLAY_MODE_LABELS: Record<DisplayMode, string> = {
  together: "All together",
  single: "One at a time",
};

export function isDisplayMode(value: unknown): value is DisplayMode {
  return DISPLAY_MODES.some((mode) => mode === value);
}

type Keyed = { key: string };

export function visibleAyahs<T extends Keyed>(ayahs: T[], mode: DisplayMode, activeKey: string | null): T[] {
  if (mode === ALL_TOGETHER) return ayahs;
  const current = ayahs.find((ayah) => ayah.key === activeKey) ?? ayahs[0];
  return current === undefined ? [] : [current];
}

export function fitGroups<T>(ayahs: T[], mode: DisplayMode): T[][] {
  if (mode === ALL_TOGETHER) return [ayahs];
  return ayahs.map((ayah) => [ayah]);
}
