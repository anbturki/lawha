export const SAVE_FAILURES = ["text", "changed", "too-long", "blocked", "memory", "again", "unknown"] as const;
export type SaveFailure = (typeof SAVE_FAILURES)[number];

export const SAVE_WAYS = ["download", "share"] as const;
export type SaveWay = (typeof SAVE_WAYS)[number];

export const SAVE_FAILURE_TEXT: Record<SaveFailure, string> = {
  text: "This browser does not draw the Arabic text exactly, so no photo was saved. Update it, or use another browser.",
  changed: "Something changed the words on this page, so no photo was saved. Turn off translation, reload the page and try again.",
  "too-long": "The verses are too long for this shape and font. Pick fewer verses or a taller shape.",
  blocked: "A privacy setting of this browser changes pictures made by a page, so no photo was saved. Use another browser, or allow it for this site.",
  memory: "The browser ran out of memory for the photo. Close other tabs and try again.",
  again: "The photo is ready. Tap Save photo once more.",
  unknown: "The photo could not be saved. Try again.",
};

export class SaveError extends Error {
  constructor(readonly reason: SaveFailure) {
    super(SAVE_FAILURE_TEXT[reason]);
    this.name = "SaveError";
  }
}
