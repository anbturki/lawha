export const RATIOS = ["9:16", "4:5", "1:1"] as const;
export type Ratio = (typeof RATIOS)[number];

export const DEFAULT_MAX_VERSES = 20;

export const EXPORT_KIND = { video: "video", photo: "photo", text: "text" } as const;
export type ExportKind = (typeof EXPORT_KIND)[keyof typeof EXPORT_KIND];

export const DIM_LEVEL_NAMES = ["None", "Light", "Medium", "Strong"] as const;
export type DimLevelName = (typeof DIM_LEVEL_NAMES)[number];
export const [NO_DIM, , PHOTO_DIM] = DIM_LEVEL_NAMES;

export const DIM_ALPHAS: Record<DimLevelName, number> = {
  None: 0,
  Light: 0.15,
  Medium: 0.4,
  Strong: 0.65,
};

export function isRatio(value: unknown): value is Ratio {
  return RATIOS.some((ratio) => ratio === value);
}

export function isExportKind(value: unknown): value is ExportKind {
  return Object.values(EXPORT_KIND).some((kind) => kind === value);
}

export function isDimLevelName(value: unknown): value is DimLevelName {
  return DIM_LEVEL_NAMES.some((name) => name === value);
}

export type SafeZone = { top: number; bottom: number };

export const SAFE_ZONES: Record<Ratio, SafeZone> = {
  "9:16": { top: 240, bottom: 520 },
  "4:5": { top: 0, bottom: 0 },
  "1:1": { top: 0, bottom: 0 },
};

export type OutputSize = { width: number; height: number };

export const OUTPUT_SIZES: Record<Ratio, OutputSize> = {
  "9:16": { width: 1080, height: 1920 },
  "4:5": { width: 1080, height: 1350 },
  "1:1": { width: 1080, height: 1080 },
};
