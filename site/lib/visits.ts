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
} as const;
export type VisitEvent = (typeof VISIT_EVENTS)[keyof typeof VISIT_EVENTS];

export const PLACES = ["header", "hero", "outputs", "app", "needs", "footer", "sidebar", "article", "search", "not-found"] as const;
export type Place = (typeof PLACES)[number];

type NoDetails = Record<never, never>;
type Details = {
  [Name in VisitEvent]: Name extends typeof VISIT_EVENTS.searchUsed
    ? { results: number }
    : Name extends typeof VISIT_EVENTS.themeChanged
      ? { theme: ThemeChoice }
      : Name extends typeof VISIT_EVENTS.pictureOpened
        ? { picture: string }
        : NoDetails;
};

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
