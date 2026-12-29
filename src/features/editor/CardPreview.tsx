"use client";

import { PauseIcon, PlayIcon } from "lucide-react";
import { backgroundUrl, describeBackground } from "@/backgrounds/catalogue";
import { Button } from "@/components/ui/button";
import { DIM_ALPHAS, EXPORT_KIND, OUTPUT_SIZES } from "@/domain/constants";
import { ALL_TOGETHER } from "@/domain/display-mode";
import { RECITER_NAMES } from "@/reciters/constants";
import { ShareCard, type Brand, type LineReveal } from "@/render/ShareCard";
import type { Ayah } from "@/quran/store";
import type { EditorState } from "./editor-state";
import { useFitScale } from "./use-fit-scale";
import type { RangeAudio } from "./use-range-audio";

type Props = {
  state: EditorState;
  surahNameArabic: string;
  shown: Ayah[];
  reveal: LineReveal | null;
  brand: Brand | null;
  audio: RangeAudio | null;
};

export function CardPreview({ state, surahNameArabic, shown, reveal, brand, audio }: Props) {
  const { ref, scale } = useFitScale(OUTPUT_SIZES[state.ratio]);
  const isVideo = state.kind === EXPORT_KIND.video;
  const { ink, onLight } = describeBackground(state.backgroundId);
  const isTogether = isVideo && state.display === ALL_TOGETHER;

  return (
    <div ref={ref} className="flex h-full w-full items-center justify-center">
      <div className="relative">
        <div data-testid="card-preview">
          <ShareCard
            ayahs={shown}
            surahNameArabic={surahNameArabic}
            reciterNameArabic={isVideo ? RECITER_NAMES[state.reciterId].arabic : null}
            ratio={state.ratio}
            background={{ imageUrl: backgroundUrl(state.backgroundId, state.ratio), dimAlpha: DIM_ALPHAS[state.dim], ink, onLight }}
            brand={state.showBrand ? brand : null}
            fontId={state.fontId}
            activeAyahKey={isTogether ? (audio?.playback?.key ?? null) : null}
            reveal={reveal}
            scale={scale}
          />
        </div>
        {isVideo && audio !== null ? (
          <Button
            size="icon"
            className="absolute bottom-3 left-3 size-11 rounded-full"
            aria-label={audio.playing ? "Stop the recitation" : "Play the recitation"}
            onClick={() => void audio.toggle()}
          >
            {audio.playing ? <PauseIcon /> : <PlayIcon />}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
