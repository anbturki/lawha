import type { Ratio } from "@/domain/constants";
import { BUILT_IN_BACKGROUNDS, BUILT_IN_DRAWINGS, LIGHT_INK, isBuiltInBackground } from "./built-in";

const PHOTO_ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.webp$/;
const PHOTO_LABEL = "Your photo";

export type Background = { id: string; label: string; ink: string; onLight: boolean };

export function isPhotoId(value: string): boolean {
  return PHOTO_ID.test(value);
}

export function isBackgroundId(value: string): boolean {
  return isBuiltInBackground(value) || isPhotoId(value);
}

export function backgroundUrl(id: string, ratio: Ratio): string {
  const url = `/api/backgrounds/${id}`;
  return isBuiltInBackground(id) ? `${url}?shape=${ratio}` : url;
}

export function describeBackground(id: string): Background {
  if (!isBuiltInBackground(id)) return { id, label: PHOTO_LABEL, ink: LIGHT_INK, onLight: false };
  const { label, ink, onLight } = BUILT_IN_DRAWINGS[id];
  return { id, label, ink, onLight };
}

export const builtInBackgrounds: Background[] = BUILT_IN_BACKGROUNDS.map(describeBackground);
