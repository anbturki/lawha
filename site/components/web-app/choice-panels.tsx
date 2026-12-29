import { useId, useRef, type ReactNode } from "react";
import { BUILT_IN_BACKGROUNDS, BUILT_IN_DRAWINGS, type BuiltInBackgroundId } from "@/backgrounds/built-in";
import { DEFAULT_MAX_VERSES, DIM_LEVEL_NAMES, RATIOS, type DimLevelName, type Ratio } from "@/domain/constants";
import { QURAN_FONTS, QURAN_FONT_FACES, type QuranFontId } from "@/domain/fonts";
import { backgroundFileUrl } from "~/lib/backgrounds";
import { PANELS, withinLimits, type Choices, type Panel, type SurahChoice } from "~/lib/web-app-params";
import styles from "./web-app.module.css";

const PANEL_LABELS: Record<Panel, string> = { verses: "Verses", shape: "Shape", font: "Font", background: "Background" };
const RATIO_LABELS: Record<Ratio, string> = { "9:16": "Story", "4:5": "Post", "1:1": "Square" };

type Verses = Pick<Choices, "surah" | "from" | "to">;

type Props = {
  choices: Choices;
  surahs: SurahChoice[];
  versesCount: number;
  ownPhotoUrl: string | null;
  isOwnPhotoShown: boolean;
  dim: DimLevelName;
  onPanel: (panel: Panel) => void;
  onVerses: (verses: Verses) => void;
  onRatio: (ratio: Ratio) => void;
  onFont: (fontId: QuranFontId) => void;
  onBackground: (id: BuiltInBackgroundId) => void;
  onDim: (dim: DimLevelName) => void;
  onShowOwnPhoto: () => void;
  onPhotoFile: (file: File) => void;
};

function numbers(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, index) => from + index);
}

function Select({ label, value, children, onChange }: { label: string; value: number; children: ReactNode; onChange: (value: number) => void }) {
  const id = useId();
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(event) => onChange(Number(event.target.value))}>
        {children}
      </select>
    </div>
  );
}

function VersePanel({ choices, surahs, versesCount, onVerses }: Pick<Props, "choices" | "surahs" | "versesCount" | "onVerses">) {
  const { surah, from, to } = choices;
  const lastTo = Math.min(from + DEFAULT_MAX_VERSES - 1, versesCount);
  return (
    <div className={styles.fields}>
      <Select label="Surah" value={surah} onChange={(next) => onVerses({ surah: next, from: 1, to: 1 })}>
        {surahs.map(({ number, nameSimple }) => (
          <option key={number} value={number}>{`${number}. ${nameSimple}`}</option>
        ))}
      </Select>
      <Select label="From" value={from} onChange={(next) => onVerses({ surah, ...withinLimits(next, Math.max(next, to), versesCount) })}>
        {numbers(1, versesCount).map((number) => (
          <option key={number}>{number}</option>
        ))}
      </Select>
      <Select label="To" value={to} onChange={(next) => onVerses({ surah, from, to: next })}>
        {numbers(from, lastTo).map((number) => (
          <option key={number}>{number}</option>
        ))}
      </Select>
    </div>
  );
}

function BackgroundPanel(props: Pick<Props, "choices" | "ownPhotoUrl" | "isOwnPhotoShown" | "dim" | "onBackground" | "onDim" | "onShowOwnPhoto" | "onPhotoFile">) {
  const { choices, ownPhotoUrl, isOwnPhotoShown, dim, onBackground, onDim, onShowOwnPhoto, onPhotoFile } = props;
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <div className={styles.swatches}>
        {BUILT_IN_BACKGROUNDS.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={!isOwnPhotoShown && id === choices.backgroundId}
            aria-label={BUILT_IN_DRAWINGS[id].label}
            title={BUILT_IN_DRAWINGS[id].label}
            style={{ backgroundImage: `url("${backgroundFileUrl(id, "1:1")}")` }}
            onClick={() => onBackground(id)}
          />
        ))}
        {ownPhotoUrl === null ? null : (
          <button type="button" className="ph-no-capture" aria-pressed={isOwnPhotoShown} aria-label="Your photo" title="Your photo" style={{ backgroundImage: `url("${ownPhotoUrl}")` }} onClick={onShowOwnPhoto} />
        )}
      </div>
      <div className={styles.photo}>
        <button type="button" onClick={() => input.current?.click()}>
          {ownPhotoUrl === null ? "Use your own photo" : "Change your photo"}
        </button>
        <input
          ref={input}
          type="file"
          accept="image/*"
          hidden
          className="ph-no-capture"
          aria-label="Your own photo"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file !== undefined) onPhotoFile(file);
          }}
        />
        <p>
          It stays in this browser. The site <a href="/docs/security#this-website">counts visits</a>, without your photo.
        </p>
      </div>
      <fieldset>
        <legend>Shade</legend>
        {DIM_LEVEL_NAMES.map((name) => (
          <button key={name} type="button" aria-pressed={name === dim} onClick={() => onDim(name)}>
            {name}
          </button>
        ))}
      </fieldset>
    </>
  );
}

/** Beside the preview all four are in view. On a phone the row of names picks one. */
export function ChoicePanels(props: Props) {
  const { choices, onPanel, onRatio, onFont } = props;
  const content: Record<Panel, ReactNode> = {
    verses: <VersePanel {...props} />,
    shape: RATIOS.map((ratio) => (
      <button key={ratio} type="button" aria-pressed={ratio === choices.ratio} onClick={() => onRatio(ratio)}>
        {RATIO_LABELS[ratio]} {ratio}
      </button>
    )),
    font: QURAN_FONTS.map((id) => (
      <button key={id} type="button" aria-pressed={id === choices.fontId} onClick={() => onFont(id)}>
        {QURAN_FONT_FACES[id].label}
      </button>
    )),
    background: <BackgroundPanel {...props} />,
  };
  return (
    <>
      <div className={styles.tabs} role="group" aria-label="What to change">
        {PANELS.map((panel) => (
          <button key={panel} type="button" aria-pressed={panel === choices.panel} onClick={() => onPanel(panel)}>
            {PANEL_LABELS[panel]}
          </button>
        ))}
      </div>
      <div className={styles.panels}>
        {PANELS.map((panel) => (
          <section key={panel} data-open={panel === choices.panel} aria-label={PANEL_LABELS[panel]}>
            <h2>{PANEL_LABELS[panel]}</h2>
            <div className={styles.options}>{content[panel]}</div>
          </section>
        ))}
      </div>
    </>
  );
}
