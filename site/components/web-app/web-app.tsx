"use client";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BUILT_IN_DRAWINGS } from "@/backgrounds/built-in";
import { CardLayoutError, fitFontSize } from "@/domain/card-layout";
import { DIM_ALPHAS, NO_DIM, PHOTO_DIM, type DimLevelName } from "@/domain/constants";
import type { CardPicture } from "@/render/paint-card";
import { buildPlainText } from "@/render/plain-text";
import type { ShareCardProps } from "@/render/ShareCard";
import { BrandMark } from "~/components/brand-mark";
import { currentEngine } from "~/lib/engine";
import { SaveError } from "~/lib/save-outcome";
import { appName } from "~/lib/shared";
import { OWN_PHOTO, VISIT_EVENTS, track } from "~/lib/visits";
import { backgroundFileUrl } from "~/lib/backgrounds";
import { readChoices, toQuery, type Choices, type SurahChoice } from "~/lib/web-app-params";
import { ChoicePanels } from "./choice-panels";
import { loadBackground, loadFonts, loadSurah } from "./downloads";
import { InstallDialog } from "./install-dialog";
import { OwnPhotoError, PHOTO_INK, openOwnPhoto, type OwnPhoto } from "./own-photo";
import { Preview } from "./preview";
import { drawPhoto, handOver } from "./save-photo";
import { useLoad } from "./use-load";
import styles from "./web-app.module.css";

const PLACE = "web-app";
const COPY_FAILED = "This browser did not allow copying.";
const PHOTO_FAILED = "This photo could not be opened. Choose another one.";

/** One finished look: everything it needs has been downloaded. */
export type Scene = { key: string; card: Omit<ShareCardProps, "scale">; picture: CardPicture };
type OwnPhotoChoice = { photo: OwnPhoto; isShown: boolean; dim: DimLevelName };
type Note = { text: string; isProblem: boolean };

function layoutProblem(card: Scene["card"]): string | null {
  try {
    fitFontSize({ ratio: card.ratio, fontId: card.fontId, verses: card.ayahs, hasReciter: false });
    return null;
  } catch (error) {
    if (error instanceof CardLayoutError) return error.message;
    throw error;
  }
}

async function loadScene(key: string, choices: Choices, surahNameArabic: string, own: OwnPhotoChoice | null): Promise<Scene> {
  const { surah, from, to, ratio, fontId, backgroundId } = choices;
  const [ayahs, drawing] = await Promise.all([loadSurah(surah), own === null ? loadBackground(backgroundId, ratio) : null, loadFonts(fontId)]);
  const { ink, onLight } = own === null ? BUILT_IN_DRAWINGS[backgroundId] : PHOTO_INK;
  const source = own?.photo.canvas ?? drawing;
  if (source === null) throw new Error("No background");
  const imageUrl = own?.photo.url ?? backgroundFileUrl(backgroundId, ratio);
  const dim = own?.dim ?? choices.dim;
  return {
    key,
    picture: { source, width: source.width, height: source.height },
    card: {
      ayahs: ayahs.filter(({ number }) => number >= from && number <= to),
      surahNameArabic,
      reciterNameArabic: null,
      ratio,
      background: { imageUrl, dimAlpha: DIM_ALPHAS[dim], ink, onLight },
      brand: null,
      fontId,
      activeAyahKey: null,
      reveal: null,
    },
  };
}

export function WebApp({ surahs }: { surahs: SurahChoice[] }) {
  const params = useSearchParams();
  const choices = readChoices(new URLSearchParams(params), surahs);
  const { surah, from, to, ratio, fontId, backgroundId } = choices;
  const chosenSurah = surahs.find(({ number }) => number === surah);
  const nameArabic = chosenSurah?.nameArabic ?? "";
  const nameSimple = chosenSurah?.nameSimple ?? "";

  const [ownPhoto, setOwnPhoto] = useState<OwnPhotoChoice | null>(null);
  const [note, setNote] = useState<Note | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const hanger = useRef<HTMLDivElement>(null);
  const drawn = useRef<{ key: string; photo: Blob } | null>(null);

  const shownPhoto = ownPhoto?.isShown ? ownPhoto : null;
  const look = shownPhoto === null ? [backgroundId, choices.dim] : [shownPhoto.photo.url, shownPhoto.dim];
  const key = [surah, from, to, ratio, fontId, ...look].join("|");
  const scene = useLoad(key, () => loadScene(key, choices, nameArabic, shownPhoto));
  const problem = scene.value === null ? null : layoutProblem(scene.value.card);
  const isReady = scene.value?.key === key && problem === null && !isWorking;
  const verses = { surah, verses: to - from + 1 };

  useEffect(() => track(VISIT_EVENTS.appOpened, PLACE, {}), []);
  useEffect(() => setNote(null), [key]);

  const change = (next: Partial<Choices>) => {
    window.history.replaceState(null, "", toQuery(new URLSearchParams(params), { ...choices, ...next }));
  };
  const setInstall = (isInstallOpen: boolean) => {
    const query = toQuery(new URLSearchParams(params), { ...choices, isInstallOpen });
    if (isInstallOpen) window.history.pushState(null, "", query);
    else window.history.replaceState(null, "", query);
  };

  const onPhotoFile = async (file: File) => {
    setNote(null);
    setIsWorking(true);
    try {
      const photo = await openOwnPhoto(file);
      if (ownPhoto !== null) URL.revokeObjectURL(ownPhoto.photo.url);
      setOwnPhoto({ photo, isShown: true, dim: PHOTO_DIM });
      track(VISIT_EVENTS.ownPhotoUsed, PLACE, {});
    } catch (error) {
      setNote({ text: error instanceof OwnPhotoError ? error.message : PHOTO_FAILED, isProblem: true });
    } finally {
      setIsWorking(false);
    }
  };

  const onSave = async () => {
    if (!isReady || hanger.current === null || scene.value === null) return;
    const engine = currentEngine();
    const startedAt = performance.now();
    setNote(null);
    setIsWorking(true);
    try {
      const { card, picture } = scene.value;
      const photo = drawn.current?.key === key ? drawn.current.photo : await drawPhoto({ hanger: hanger.current, ratio, fontId, picture, ayahs: card.ayahs, surahNameArabic: card.surahNameArabic });
      drawn.current = { key, photo };
      const duration = Math.round(performance.now() - startedAt);
      const way = await handOver(photo, `lawha-${surah}-${from}-${to}-${ratio.replace(":", "x")}.png`);
      if (way === null) return;
      setNote({ text: way === "download" ? "Photo saved." : "Photo shared.", isProblem: false });
      const background = shownPhoto === null ? backgroundId : OWN_PHOTO;
      track(VISIT_EVENTS.photoExported, PLACE, { ...verses, font: fontId, shape: ratio, background, engine, way, duration_ms: duration });
    } catch (error) {
      const failure = error instanceof SaveError ? error : new SaveError("unknown");
      setNote({ text: failure.message, isProblem: failure.reason !== "again" });
      track(VISIT_EVENTS.exportFailed, PLACE, { reason: failure.reason, engine });
    } finally {
      setIsWorking(false);
    }
  };

  const onCopy = async () => {
    if (scene.value?.key !== key) return;
    try {
      await navigator.clipboard.writeText(buildPlainText(scene.value.card.ayahs, nameArabic));
      setNote({ text: "Text copied, with its source.", isProblem: false });
      track(VISIT_EVENTS.textCopied, PLACE, verses);
    } catch {
      setNote({ text: COPY_FAILED, isProblem: true });
    }
  };

  return (
    <main className={styles.tool} data-place={PLACE}>
      <header className={styles.top}>
        <a href="/" className="brand">
          <BrandMark />
          {appName}
        </a>
        <nav>
          <a href="/docs/web-app">Help</a>
          <button
            type="button"
            onClick={() => {
              track(VISIT_EVENTS.installForVideo, PLACE, {});
              setInstall(true);
            }}
          >
            Make a video
          </button>
        </nav>
      </header>

      <Preview scene={scene.value} label={`${nameSimple}, ${from === to ? `verse ${from}` : `verses ${from} to ${to}`}`} hanger={hanger} problem={problem} hasFailed={scene.error !== null} onRetry={scene.retry} />

      <div className={styles.side}>
        <ChoicePanels
          choices={choices}
          surahs={surahs}
          versesCount={chosenSurah?.versesCount ?? 1}
          ownPhotoUrl={ownPhoto?.photo.url ?? null}
          isOwnPhotoShown={shownPhoto !== null}
          dim={shownPhoto?.dim ?? choices.dim}
          onPanel={(panel) => change({ panel })}
          onVerses={(next) => {
            change(next);
            track(VISIT_EVENTS.versesPicked, PLACE, { surah: next.surah, verses: next.to - next.from + 1 });
          }}
          onRatio={(next) => {
            change({ ratio: next });
            track(VISIT_EVENTS.shapeChosen, PLACE, { shape: next });
          }}
          onFont={(next) => {
            change({ fontId: next });
            track(VISIT_EVENTS.fontChosen, PLACE, { font: next });
          }}
          onBackground={(next) => {
            setOwnPhoto((current) => current && { ...current, isShown: false });
            change({ backgroundId: next, dim: NO_DIM });
            track(VISIT_EVENTS.backgroundChosen, PLACE, { background: next });
          }}
          onDim={(next) => {
            if (shownPhoto === null) change({ dim: next });
            else setOwnPhoto({ ...shownPhoto, dim: next });
          }}
          onShowOwnPhoto={() => setOwnPhoto((current) => current && { ...current, isShown: true })}
          onPhotoFile={(file) => void onPhotoFile(file)}
        />
        <div className={styles.finish}>
          <p role="status" data-problem={note?.isProblem}>
            {note?.text}
          </p>
          <div>
            <button type="button" className={styles.save} disabled={!isReady} onClick={() => void onSave()}>
              Save photo
            </button>
            <button type="button" disabled={scene.value?.key !== key} onClick={() => void onCopy()}>
              Copy text
            </button>
          </div>
        </div>
      </div>

      <InstallDialog isOpen={choices.isInstallOpen} onClose={() => setInstall(false)} />
    </main>
  );
}
