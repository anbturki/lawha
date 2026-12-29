import type { BuiltInBackgroundId } from "@/backgrounds/built-in";
import type { Ratio } from "@/domain/constants";
import type { QuranFontId } from "@/domain/fonts";
import type { Engine } from "./engine";
import type { SaveFailure, SaveWay } from "./save-outcome";
import type { ThemeChoice } from "./themes";

/** Everything the website reports by name. Page views, clicks, scrolling, speed and errors are reported by PostHog itself. */
export const VISIT_EVENTS = {
  installCopied: "install command copied",
  codeCopied: "code copied",
  githubOpened: "github opened",
  npmOpened: "npm opened",
  docsOpened: "docs opened",
  searchUsed: "docs search used",
  themeChanged: "theme changed",
  pictureOpened: "gallery picture opened",
  pageMissing: "404 seen",
  appOpened: "app opened",
  versesPicked: "verses picked",
  fontChosen: "font chosen",
  shapeChosen: "shape chosen",
  backgroundChosen: "background chosen",
  ownPhotoUsed: "own photo used",
  photoExported: "photo exported",
  textCopied: "text copied",
  exportFailed: "export failed",
  installForVideo: "install for video clicked",
} as const;
export type VisitEvent = (typeof VISIT_EVENTS)[keyof typeof VISIT_EVENTS];

export const PLACES = ["header", "hero", "outputs", "app", "needs", "footer", "sidebar", "article", "search", "not-found", "web-app"] as const;
export type Place = (typeof PLACES)[number];

export const OWN_PHOTO = "own";

type NoDetails = Record<never, never>;
type Verses = { surah: number; verses: number };
type SpecialDetails = {
  [VISIT_EVENTS.searchUsed]: { results: number };
  [VISIT_EVENTS.themeChanged]: { theme: ThemeChoice };
  [VISIT_EVENTS.pictureOpened]: { picture: string };
  [VISIT_EVENTS.versesPicked]: Verses;
  [VISIT_EVENTS.fontChosen]: { font: QuranFontId };
  [VISIT_EVENTS.shapeChosen]: { shape: Ratio };
  [VISIT_EVENTS.backgroundChosen]: { background: BuiltInBackgroundId };
  [VISIT_EVENTS.photoExported]: Verses & {
    font: QuranFontId;
    shape: Ratio;
    background: BuiltInBackgroundId | typeof OWN_PHOTO;
    engine: Engine;
    way: SaveWay;
    duration_ms: number;
  };
  [VISIT_EVENTS.textCopied]: Verses;
  [VISIT_EVENTS.exportFailed]: { reason: SaveFailure; engine: Engine };
};
type Details = { [Name in VisitEvent]: Name extends keyof SpecialDetails ? SpecialDetails[Name] : NoDetails };

type PostHog = { capture(name: VisitEvent, properties: object): void };
declare global {
  interface Window {
    posthog?: PostHog;
  }
}

const SITE = "lawha";
const READY = "visits:ready";

/** `public/visits.js` loads PostHog on the real address only, so everywhere else this does nothing. */
export function track<Name extends VisitEvent>(name: Name, place: Place, details: Details[Name]): void {
  const send = () => window.posthog?.capture(name, { site: SITE, place, ...details });
  if (window.posthog === undefined) window.addEventListener(READY, send, { once: true });
  else send();
}

export function isPlace(value: string | undefined): value is Place {
  return PLACES.some((place) => place === value);
}
