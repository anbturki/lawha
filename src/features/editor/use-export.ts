import { useState } from "react";
import { z } from "zod";
import { EXPORT_KIND } from "@/domain/constants";
import type { EditorState } from "./editor-state";

export type Notice = { text: string; isError: boolean };

const errorResponseSchema = z.object({ error: z.string() });
const FILE_NAME = /filename="([^"]+)"/;
const FALLBACK_NAME = "quran-export";

function save(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

async function download(state: EditorState, rightsConfirmed: boolean): Promise<void> {
  const { kind, display, surah, from, to, ratio, reciterId, backgroundId, dim, showBrand, fontId } = state;
  const response = await fetch("/api/export", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ kind, display, rightsConfirmed, surah, from, to, ratio, reciterId, backgroundId, dim, showBrand, fontId }),
  }).catch(() => null);
  if (response === null) throw new Error("Lawha is not running any more. Start it again.");
  if (!response.ok) {
    const parsed = errorResponseSchema.safeParse(await response.json().catch(() => null));
    throw new Error(parsed.data?.error ?? "The export failed.");
  }
  const name = FILE_NAME.exec(response.headers.get("content-disposition") ?? "")?.[1] ?? FALLBACK_NAME;
  save(await response.blob(), name);
}

export function useExport() {
  const [isWorking, setIsWorking] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  async function run(state: EditorState, rightsConfirmed: boolean, plainText: string) {
    setIsWorking(true);
    setNotice(null);
    try {
      if (state.kind === EXPORT_KIND.text) {
        await navigator.clipboard.writeText(plainText);
        setNotice({ text: "Text copied.", isError: false });
      } else {
        await download(state, rightsConfirmed);
        setNotice({ text: "Saved to your downloads.", isError: false });
      }
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : "The export failed.", isError: true });
    } finally {
      setIsWorking(false);
    }
  }

  return { isWorking, notice, clearNotice: () => setNotice(null), run };
}
