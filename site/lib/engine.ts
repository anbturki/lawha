export const ENGINES = ["chromium", "webkit", "gecko"] as const;
export type Engine = (typeof ENGINES)[number];

export function currentEngine(): Engine {
  if ("mozInnerScreenX" in window) return "gecko";
  return "GestureEvent" in window ? "webkit" : "chromium";
}

/** Only Safari on iPhone and iPad has `standalone`. There the share sheet is the way to the photo library. */
export function isAppleTouchDevice(): boolean {
  return "standalone" in navigator && navigator.maxTouchPoints > 1;
}
