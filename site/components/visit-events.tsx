"use client";
import { useTheme } from "fumadocs-ui/provider/base";
import { useEffect, useRef } from "react";
import { docsRoute, npmUrl, repositoryUrl } from "~/lib/shared";
import { isThemeChoice } from "~/lib/themes";
import { VISIT_EVENTS, isPlace, track, type Place } from "~/lib/visits";

const LANDMARKS: Partial<Record<string, Place>> = { "nd-nav": "header", "nd-subnav": "header", "nd-sidebar": "sidebar", "nd-sidebar-mobile": "sidebar", "nd-page": "article" };

function placeOf(element: Element): Place {
  const marked = element.closest<HTMLElement>("[data-place]")?.dataset.place;
  if (isPlace(marked)) return marked;
  const landmark = element.closest(Object.keys(LANDMARKS).map((id) => `#${id}`).join(","));
  return LANDMARKS[landmark?.id ?? ""] ?? "header";
}

function linkEvent(link: HTMLAnchorElement) {
  if (link.href.startsWith(repositoryUrl)) return VISIT_EVENTS.githubOpened;
  if (link.href.startsWith(npmUrl)) return VISIT_EVENTS.npmOpened;
  const isFromDocs = location.pathname.startsWith(docsRoute);
  const isToDocs = link.origin === location.origin && link.pathname.startsWith(docsRoute);
  return isToDocs && !isFromDocs ? VISIT_EVENTS.docsOpened : null;
}

function onClick(event: MouseEvent): void {
  if (!(event.target instanceof Element)) return;
  const link = event.target.closest("a");
  const name = link === null ? null : linkEvent(link);
  if (link !== null && name !== null) track(name, placeOf(link), {});
  const copyButton = event.target.closest("figure.shiki button");
  if (copyButton !== null) track(VISIT_EVENTS.codeCopied, placeOf(copyButton), {});
}

/** One listener for all links and code blocks, since most of them are drawn by Fumadocs. */
export function VisitEvents() {
  const { theme } = useTheme();
  const lastTheme = useRef<string | undefined>(undefined);

  useEffect(() => {
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  useEffect(() => {
    const hasChanged = lastTheme.current !== undefined && lastTheme.current !== theme;
    lastTheme.current = theme;
    if (hasChanged && isThemeChoice(theme)) track(VISIT_EVENTS.themeChanged, "header", { theme });
  }, [theme]);

  return null;
}
