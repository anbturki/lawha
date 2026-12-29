import type { RefObject } from "react";
import { OUTPUT_SIZES, RATIOS } from "@/domain/constants";
import { useFitScale } from "@/features/editor/use-fit-scale";
import { ShareCard } from "@/render/ShareCard";
import type { Scene } from "./web-app";
import styles from "./web-app.module.css";

type Props = {
  scene: Scene | null;
  label: string;
  hanger: RefObject<HTMLDivElement | null>;
  problem: string | null;
  hasFailed: boolean;
  onRetry: () => void;
};

const [DEFAULT_RATIO] = RATIOS;

function Message({ scene, problem, hasFailed, onRetry }: Pick<Props, "scene" | "problem" | "hasFailed" | "onRetry">) {
  if (hasFailed) {
    return (
      <div className={styles.message} role="alert">
        <p>The verses, the font or the background could not be downloaded. Check your connection.</p>
        <button type="button" onClick={onRetry}>
          Try again
        </button>
      </div>
    );
  }
  if (problem !== null) return <p className={styles.message}>{problem}</p>;
  return scene === null ? <p className={styles.message}>Getting the verses</p> : null;
}

/** The card is laid out at its real size and shrunk to fit, so its lines break here as they do in the saved photo. */
export function Preview({ scene, label, hanger, problem, hasFailed, onRetry }: Props) {
  const size = OUTPUT_SIZES[scene?.card.ratio ?? DEFAULT_RATIO];
  const { ref, scale } = useFitScale(size);
  const isShown = scene !== null && problem === null && !hasFailed;

  return (
    <section className={styles.wall} aria-label="Preview">
      <div ref={ref} className={styles.room}>
        {isShown ? (
          // Session recordings leave out everything inside `ph-no-capture`, so a person's own photo is never in one.
          <div className={`${styles.panel} ph-no-capture`} role="img" aria-label={label} style={{ width: size.width * scale, height: size.height * scale }}>
            <div ref={hanger} translate="no" className="notranslate" style={{ width: size.width, height: size.height, transform: `scale(${scale})`, transformOrigin: "0 0", forcedColorAdjust: "none" }}>
              <ShareCard {...scene.card} scale={1} />
            </div>
          </div>
        ) : null}
        <Message scene={scene} problem={problem} hasFailed={hasFailed} onRetry={onRetry} />
      </div>
    </section>
  );
}
