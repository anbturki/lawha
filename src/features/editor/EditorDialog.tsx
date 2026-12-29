"use client";

import { useState, type ReactNode } from "react";
import type { Background } from "@/backgrounds/catalogue";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LockIcon } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CardLayoutError, fitFontSize } from "@/domain/card-layout";
import { EXPORT_KIND, isExportKind, type Ratio } from "@/domain/constants";
import { ALL_TOGETHER, fitGroups, visibleAyahs } from "@/domain/display-mode";
import { quranFontFamily, type QuranFontId } from "@/domain/fonts";
import { lineStartTimes, planAyahLines, shouldReveal, visibleLinesAt } from "@/domain/line-reveal";
import { rangeLabel, rangeLength } from "@/domain/range";
import type { Ayah, Surah } from "@/quran/store";
import { buildPlainText } from "@/render/plain-text";
import type { LineReveal } from "@/render/ShareCard";
import type { PublicConfig } from "@/server/public-config";
import { CardPreview } from "./CardPreview";
import { EditorControls } from "./EditorControls";
import { ExportBar } from "./ExportBar";
import { createEditorState, setBackground, type EditorState } from "./editor-state";
import { useExport } from "./use-export";
import { useRangeAudio, type AyahPlayback } from "./use-range-audio";
import { useVerses } from "./use-verses";

type Props = {
  surah: Surah;
  ayah: number;
  config: PublicConfig;
  initialPhotos: Background[];
  fontId: QuranFontId;
  onFontChange: (fontId: QuranFontId) => void;
  onClose: () => void;
};

const TAB_LABELS = { video: "Video", photo: "Photo", text: "Text" } as const;

const LAYOUT = [
  "grid gap-0 overflow-hidden p-0",
  "max-md:inset-0 max-md:h-full max-md:max-w-none max-md:translate-x-0 max-md:translate-y-0 max-md:rounded-none",
  "max-md:grid-cols-[minmax(0,1fr)] max-md:grid-rows-[auto_auto_minmax(0,5fr)_minmax(0,4fr)_auto]",
  "max-md:[grid-template-areas:'title'_'tabs'_'preview'_'controls'_'bar']",
  "md:h-[90%] md:max-w-[1120px] md:grid-cols-[340px_minmax(0,1fr)] md:grid-rows-[auto_minmax(0,1fr)_auto]",
  "md:[grid-template-areas:'title_tabs'_'controls_preview'_'controls_bar']",
].join(" ");

function layoutProblem(groups: Ayah[][], ratio: Ratio, fontId: QuranFontId, hasReciter: boolean): string | null {
  try {
    for (const verses of groups) fitFontSize({ ratio, fontId, verses, hasReciter });
    return null;
  } catch (error) {
    if (error instanceof CardLayoutError) return error.message;
    throw error;
  }
}

function planReveal(shown: Ayah[], ratio: Ratio, fontId: QuranFontId, playback: AyahPlayback | null): LineReveal | null {
  const [only] = shown;
  if (only === undefined || shown.length !== 1) return null;
  const lines = planAyahLines({ ratio, fontId, text: only.textUthmani, number: only.number });
  if (!shouldReveal(lines)) return null;
  if (playback === null || playback.key !== only.key) return { lines, visible: lines.length };
  return { lines, visible: visibleLinesAt(lineStartTimes(lines, playback.segments), playback.timeMs) };
}

function Message({ children }: { children: ReactNode }) {
  return <div className="flex h-full items-center justify-center text-center text-sm text-muted-foreground">{children}</div>;
}

function AudioKeysHelp() {
  return (
    <Message>
      <div className="flex max-w-sm flex-col gap-3">
        <p className="text-base font-medium text-foreground">Add your keys to make videos</p>
        <p>The recitations come from Quran Foundation, which gives each person their own free keys. Photos and text work without them.</p>
        <p>
          Stop Lawha, run <code className="rounded bg-card px-1.5 py-0.5 text-foreground">npx @aliturki/lawha setup</code>, and start it again.
        </p>
      </div>
    </Message>
  );
}

export function EditorDialog({ surah, ayah, config, initialPhotos, fontId, onFontChange, onClose }: Props) {
  const [state, setState] = useState<EditorState>(() =>
    createEditorState({
      surah: surah.number,
      ayah,
      versesCount: surah.versesCount,
      reciterId: config.reciter,
      fontId,
      ratio: config.shape,
      hasAudio: config.hasAudio,
    }),
  );
  const [photos, setPhotos] = useState(initialPhotos);
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const exporting = useExport();

  const range = { surah: state.surah, from: state.from, to: state.to };
  const { ayahs, hasFailed } = useVerses(range);
  const audio = useRangeAudio(state.reciterId, range);

  const isText = state.kind === EXPORT_KIND.text;
  const isVideo = state.kind === EXPORT_KIND.video;
  const display = isVideo ? state.display : ALL_TOGETHER;
  const isTooMany = rangeLength(range) > config.maxVerses;
  const tooMany = isTooMany && !isText ? `${rangeLength(range)} verses are too many for one export. The limit is ${config.maxVerses}.` : null;
  const problem = tooMany ?? (isText ? null : layoutProblem(fitGroups(ayahs, display), state.ratio, state.fontId, isVideo));
  const shown = visibleAyahs(ayahs, display, audio.playback?.key ?? null);
  const plainText = buildPlainText(ayahs, surah.nameArabic);
  const isReady = ayahs.length > 0 && problem === null;
  const canExport = isReady && (!isVideo || (config.hasAudio && rightsConfirmed));
  const notice = audio.error === null ? exporting.notice : { text: audio.error, isError: true };

  function change(next: EditorState) {
    exporting.clearNotice();
    if (next.fontId !== state.fontId) onFontChange(next.fontId);
    setState(next);
  }

  function preview(): ReactNode {
    if (hasFailed) return <Message>The verses could not be read. Is Lawha still running?</Message>;
    if (isVideo && !config.hasAudio) return <AudioKeysHelp />;
    if (problem !== null) return <Message>{problem}</Message>;
    if (ayahs.length === 0) return <Message>Loading the verses</Message>;
    if (isText) {
      return (
        <div className="h-full overflow-auto">
          <p dir="rtl" lang="ar" data-testid="plain-text" className="mx-auto max-w-lg text-right text-2xl leading-loose whitespace-pre-line" style={{ fontFamily: quranFontFamily(state.fontId) }}>
            {plainText}
          </p>
        </div>
      );
    }
    const reveal = display === ALL_TOGETHER ? null : planReveal(shown, state.ratio, state.fontId, audio.playback);
    return <CardPreview state={state} surahNameArabic={surah.nameArabic} shown={shown} reveal={reveal} brand={config.brand} audio={isVideo ? audio : null} />;
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className={LAYOUT}>
        <DialogHeader className="justify-center gap-0.5 py-3 pr-12 pl-4 [grid-area:title]">
          <DialogTitle className="text-base">{surah.nameSimple}</DialogTitle>
          <DialogDescription>{rangeLabel(range)}</DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-center bg-muted px-4 py-2 [grid-area:tabs]">
          <Tabs
            value={state.kind}
            onValueChange={(value) => {
              if (isExportKind(value)) change({ ...state, kind: value });
            }}
          >
            <TabsList className="h-9">
              {Object.values(EXPORT_KIND).map((kind) => (
                <TabsTrigger key={kind} value={kind} className="h-7 px-5 text-sm">
                  {TAB_LABELS[kind]}
                  {kind === EXPORT_KIND.video && !config.hasAudio ? <LockIcon aria-label="needs your keys" className="size-3.5" /> : null}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        <div className="min-h-0 bg-muted px-4 pt-1 pb-4 [grid-area:preview] md:px-6">{preview()}</div>

        <EditorControls
          state={state}
          config={config}
          onChange={change}
          photos={photos}
          onPhotoAdded={(photo) => {
            setPhotos((current) => [photo, ...current]);
            setState((current) => setBackground(current, photo.id));
          }}
        />

        <ExportBar
          kind={state.kind}
          ratio={state.ratio}
          notice={notice}
          hasAudio={config.hasAudio}
          rightsConfirmed={rightsConfirmed}
          onRightsConfirmed={setRightsConfirmed}
          isWorking={exporting.isWorking}
          canExport={canExport}
          onExport={() => void exporting.run(state, rightsConfirmed, plainText)}
        />
      </DialogContent>
    </Dialog>
  );
}
