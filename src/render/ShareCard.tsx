import { Fragment, type CSSProperties } from "react";
import { ayahEndMarker, toArabicDigits } from "@/domain/arabic-digits";
import { CARD_BASE_PADDING, LINE_HEIGHT_RATIO, MARK_ROOM_RATIO, cardPadding, fitFontSize } from "@/domain/card-layout";
import { OUTPUT_SIZES, type Ratio } from "@/domain/constants";
import { quranFontFamily, type QuranFontId } from "@/domain/fonts";
import { groupMarksWithWords } from "@/domain/mark-groups";
import { SURAH_TITLE_FONT, surahTitle } from "@/domain/surah-title";
import { LINE_FADE_MS } from "@/domain/video-timeline";
import type { Ayah } from "@/quran/store";
import { creditLines } from "./credit";

export type LineReveal = { lines: string[]; visible: number };
export type Brand = { name: string; logoUrl: string | null };
export type CardBackground = { imageUrl: string; dimAlpha: number; ink: string; onLight: boolean };

export type ShareCardProps = {
  ayahs: Ayah[];
  surahNameArabic: string;
  reciterNameArabic: string | null;
  ratio: Ratio;
  background: CardBackground;
  brand: Brand | null;
  fontId: QuranFontId;
  activeAyahKey: string | null;
  reveal: LineReveal | null;
  scale: number;
};

const WAVEFORM_BARS = 7;
const WAVEFORM_BAR_HEIGHT = 36;
const NO_BREAK_SPACE = "\u00A0";
const LABEL_FONT = "'Noto Sans Arabic', sans-serif";
const CREDIT_FONT = "'Geist Variable', sans-serif";
const INACTIVE_AYAH_OPACITY = 0.35;
const SOFT = 0.78;

/** Three digits need smaller figures to stay inside the ring. */
const SEAL_FONT_SIZES = [0.56, 0.5, 0.42] as const;
const SEAL_SIZE = 0.98;

function subtitleFor(ayahs: Ayah[]): string {
  const first = ayahs[0];
  const last = ayahs[ayahs.length - 1];
  if (first === undefined || last === undefined) return "";
  const from = toArabicDigits(first.number);
  const ayahPart = ayahs.length === 1 ? `الآية ${from}` : `الآيات ${from} - ${toArabicDigits(last.number)}`;
  return `${ayahPart} · الجزء ${toArabicDigits(first.juz)} · الصفحة ${toArabicDigits(first.page)}`;
}

function AyahSeal({ number }: { number: number }) {
  const digits = toArabicDigits(number);
  const fontSize = SEAL_FONT_SIZES[digits.length - 1] ?? SEAL_FONT_SIZES[2];
  const ring = `${(SEAL_SIZE / fontSize).toFixed(3)}em`;
  const style: CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    verticalAlign: "middle",
    boxSizing: "border-box",
    width: ring,
    height: ring,
    marginInline: "0.2em",
    // The verse fonts reserve much more room above a line than below it, which pushes figures down.
    fontFamily: LABEL_FONT,
    fontSize: `${fontSize}em`,
    lineHeight: 1,
    borderRadius: "50%",
    border: "0.08em solid currentColor",
  };
  return (
    <span data-seal={number} style={style}>
      {digits}
    </span>
  );
}

function RevealedLine({ line, number }: { line: string; number: number }) {
  const marker = ayahEndMarker(number);
  if (!line.endsWith(marker)) return <>{line}</>;
  return (
    <>
      {line.slice(0, -marker.length)}
      <AyahSeal number={number} />
    </>
  );
}

const KEEP_TOGETHER: CSSProperties = { whiteSpace: "nowrap" };

/** The verse unchanged. A word keeps its pause mark beside it, and the last word keeps the verse number. */
function AyahText({ text, number }: { text: string; number: number }) {
  const groups = groupMarksWithWords(text);
  const last = groups.pop() ?? "";
  return (
    <>
      {groups.map((group, index) => {
        if (!group.includes(" ")) return `${group} `;
        return (
          <Fragment key={index}>
            <span style={KEEP_TOGETHER}>{group}</span>{" "}
          </Fragment>
        );
      })}
      <span style={KEEP_TOGETHER}>
        {last}
        {NO_BREAK_SPACE}
        <AyahSeal number={number} />
      </span>
    </>
  );
}

function ayahStyle(key: string, activeKey: string | null): CSSProperties | undefined {
  if (activeKey === null || activeKey === key) return undefined;
  return { opacity: INACTIVE_AYAH_OPACITY };
}

function BrandMark({ brand, px }: { brand: Brand; px: (value: number) => number }) {
  return (
    <div data-part="brand" style={{ display: "flex", alignItems: "center", gap: px(16), height: px(48) }}>
      {brand.logoUrl === null ? null : (
        // eslint-disable-next-line @next/next/no-img-element -- drawn at an exact size for the export
        <img src={brand.logoUrl} alt="" style={{ height: px(48), width: "auto" }} />
      )}
      {brand.name === "" ? null : (
        <bdi style={{ fontFamily: `'Geist Variable', ${LABEL_FONT}`, fontSize: px(30), fontWeight: 500, whiteSpace: "nowrap", opacity: SOFT }}>{brand.name}</bdi>
      )}
    </div>
  );
}

function Reciter({ name, px }: { name: string; px: (value: number) => number }) {
  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: px(14), height: px(40) }} aria-hidden="true">
        {Array.from({ length: WAVEFORM_BARS }, (_, index) => (
          <div key={index} data-bar style={{ width: px(7), height: px(WAVEFORM_BAR_HEIGHT), background: "currentColor", borderRadius: px(4) }} />
        ))}
      </div>
      <div dir="rtl" lang="ar" style={{ fontFamily: LABEL_FONT, fontSize: px(28), lineHeight: 1.4, opacity: SOFT }}>
        تلاوة بصوت
      </div>
      <div dir="rtl" lang="ar" style={{ fontFamily: LABEL_FONT, fontSize: px(46), lineHeight: 1.4, fontWeight: 600 }}>
        {name}
      </div>
    </>
  );
}

export function ShareCard(props: ShareCardProps) {
  const { ayahs, surahNameArabic, reciterNameArabic, ratio, background, brand, fontId, activeAyahKey, reveal, scale } = props;
  const px = (value: number) => value * scale;
  const { width, height } = OUTPUT_SIZES[ratio];
  const padding = cardPadding(ratio);
  const hasReciter = reciterNameArabic !== null;
  const fontSize = fitFontSize({ ratio, fontId, verses: ayahs, hasReciter });

  const root: CSSProperties = {
    position: "relative",
    width: px(width),
    height: px(height),
    boxSizing: "border-box",
    overflow: "hidden",
    paddingTop: px(padding.top),
    paddingBottom: px(padding.bottom),
    paddingLeft: px(CARD_BASE_PADDING),
    paddingRight: px(CARD_BASE_PADDING),
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    alignItems: "center",
    color: background.ink,
    fontFamily: quranFontFamily(fontId),
    background: `url("${background.imageUrl}") center / cover no-repeat`,
  };

  const veilColor = background.onLight ? "255, 255, 255" : "0, 0, 0";
  const veil: CSSProperties = { position: "absolute", inset: 0, background: `rgba(${veilColor}, ${background.dimAlpha})` };
  const layer: CSSProperties = { position: "relative", display: "flex", flexDirection: "column", alignItems: "center", width: "100%" };
  const rule: CSSProperties = { flex: 1, height: Math.max(1, px(2)), background: "currentColor", opacity: 0.5 };

  return (
    <div style={root}>
      <div style={veil} />
      <div data-part="header" style={{ ...layer, gap: px(14) }}>
        {brand === null ? null : <BrandMark brand={brand} px={px} />}
        <div style={{ display: "flex", alignItems: "center", gap: px(28), width: "100%", justifyContent: "center" }}>
          <div style={{ ...rule, maxWidth: px(180) }} />
          <div dir="rtl" lang="ar" style={{ fontFamily: SURAH_TITLE_FONT, fontSize: px(76), lineHeight: 1.6, fontWeight: 700, whiteSpace: "nowrap" }}>
            {surahTitle(surahNameArabic)}
          </div>
          <div style={{ ...rule, maxWidth: px(180) }} />
        </div>
        <div dir="rtl" lang="ar" style={{ fontFamily: LABEL_FONT, fontSize: px(30), lineHeight: 1.4, opacity: SOFT }}>
          {subtitleFor(ayahs)}
        </div>
      </div>
      <div
        data-part="text"
        dir="rtl"
        lang="ar"
        style={{ position: "relative", fontSize: px(fontSize), paddingBlock: `${MARK_ROOM_RATIO}em`, lineHeight: LINE_HEIGHT_RATIO, textAlign: "center", width: "100%" }}
      >
        {reveal === null
          ? ayahs.map((ayah) => (
              <span key={ayah.key} data-ayah={ayah.key} style={ayahStyle(ayah.key, activeAyahKey)}>
                <AyahText text={ayah.textUthmani} number={ayah.number} />{" "}
              </span>
            ))
          : reveal.lines.map((line, index) => (
              <div key={index} data-line={index} style={{ whiteSpace: "nowrap", opacity: index < reveal.visible ? 1 : 0, transition: `opacity ${LINE_FADE_MS}ms ease` }}>
                <RevealedLine line={line} number={ayahs[0]?.number ?? 0} />
              </div>
            ))}
      </div>
      <div data-part="footer" style={{ ...layer, gap: px(12) }}>
        <div style={{ display: "flex", alignItems: "center", gap: px(16), width: "100%", justifyContent: "center" }}>
          <div style={{ ...rule, maxWidth: px(220) }} />
          <div style={{ width: px(10), height: px(10), background: "currentColor", transform: "rotate(45deg)" }} />
          <div style={{ ...rule, maxWidth: px(220) }} />
        </div>
        {reciterNameArabic === null ? null : <Reciter name={reciterNameArabic} px={px} />}
        <div data-part="credit" dir="ltr" style={{ fontFamily: CREDIT_FONT, fontSize: px(32), lineHeight: 1.35, textAlign: "center", opacity: SOFT }}>
          {creditLines(hasReciter).map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
      </div>
    </div>
  );
}
