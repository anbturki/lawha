"use client";
import { useState } from "react";
import { BUILT_IN_BACKGROUNDS, BUILT_IN_DRAWINGS, DEFAULT_BACKGROUND_ID, type BuiltInBackgroundId } from "@/backgrounds/built-in";
import { RATIOS, type Ratio } from "@/domain/constants";
import { DEFAULT_QURAN_FONT } from "@/domain/fonts";
import type { Ayah } from "@/quran/store";
import { ShareCard } from "@/render/ShareCard";
import { backgroundFileUrl } from "~/lib/backgrounds";
import styles from "./home.module.css";

export type Passage = { label: string; surahNameArabic: string; ayahs: Ayah[] };

/** A 1080 pixel export is 324 wide, which still fits a small phone. */
const SCALE = 0.3;

const [TALL] = RATIOS;

/** Drawn by the same code that makes the exports. */
export function Board({ passages }: { passages: [Passage, ...Passage[]] }) {
  const [passage, setPassage] = useState(passages[0]);
  const [ratio, setRatio] = useState<Ratio>(TALL);
  const [backgroundId, setBackgroundId] = useState<BuiltInBackgroundId>(DEFAULT_BACKGROUND_ID);
  const { ink, onLight } = BUILT_IN_DRAWINGS[backgroundId];

  return (
    <div className={styles.board} data-place="hero">
      <div className={styles.wall}>
        <div className={styles.panel} role="img" aria-label={`${passage.label} as a ${ratio} picture on the ${BUILT_IN_DRAWINGS[backgroundId].label} background`}>
          <ShareCard
            ayahs={passage.ayahs}
            surahNameArabic={passage.surahNameArabic}
            reciterNameArabic={null}
            ratio={ratio}
            background={{ imageUrl: backgroundFileUrl(backgroundId, ratio), dimAlpha: 0, ink, onLight }}
            brand={null}
            fontId={DEFAULT_QURAN_FONT}
            activeAyahKey={null}
            reveal={null}
            scale={SCALE}
          />
        </div>
      </div>
      <div className={styles.choices}>
        <fieldset>
          <legend>Verses</legend>
          {passages.map((choice) => (
            <button key={choice.label} type="button" aria-pressed={choice === passage} onClick={() => setPassage(choice)}>
              {choice.label}
            </button>
          ))}
        </fieldset>
        <fieldset>
          <legend>Shape</legend>
          {RATIOS.map((choice) => (
            <button key={choice} type="button" aria-pressed={choice === ratio} onClick={() => setRatio(choice)}>
              {choice}
            </button>
          ))}
        </fieldset>
        <fieldset>
          <legend>Background</legend>
          {BUILT_IN_BACKGROUNDS.map((id) => (
            <button
              key={id}
              type="button"
              className={styles.swatch}
              aria-pressed={id === backgroundId}
              aria-label={BUILT_IN_DRAWINGS[id].label}
              title={BUILT_IN_DRAWINGS[id].label}
              style={{ backgroundImage: `url("${backgroundFileUrl(id, "1:1")}")` }}
              onClick={() => setBackgroundId(id)}
            />
          ))}
        </fieldset>
      </div>
    </div>
  );
}
