"use client";

import { useSyncExternalStore } from "react";
import { isQuranFontId, type QuranFontId } from "@/domain/fonts";

const STORAGE_KEY = "lawha.quran-font";
const listeners = new Set<() => void>();
let chosen: QuranFontId | null = null;

function readStored(): QuranFontId | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return isQuranFontId(stored) ? stored : null;
  } catch {
    return null;
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function setQuranFont(id: QuranFontId) {
  chosen = id;
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // Storage can be blocked. The choice then holds until the page is closed.
  }
  listeners.forEach((listener) => listener());
}

export function useQuranFont(defaultFont: QuranFontId): [QuranFontId, (id: QuranFontId) => void] {
  const fontId = useSyncExternalStore(
    subscribe,
    () => chosen ?? readStored() ?? defaultFont,
    () => defaultFont,
  );
  return [fontId, setQuranFont];
}
