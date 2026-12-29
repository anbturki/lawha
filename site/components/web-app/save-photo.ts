import { OUTPUT_SIZES, type Ratio } from "@/domain/constants";
import type { QuranFontId } from "@/domain/fonts";
import type { Ayah } from "@/quran/store";
import { isCardOverflowing } from "@/render/card-overflow";
import { hasCardText } from "@/render/card-text";
import { CardPaintError, paintCard, type CardPicture } from "@/render/paint-card";
import { isShapedCorrectly } from "@/render/shaping";
import { isAppleTouchDevice } from "~/lib/engine";
import { SaveError, type SaveWay } from "~/lib/save-outcome";

const PNG = "image/png";
const PROBE_COLOUR = [200, 120, 40] as const;
const PROBE_SIZE = 8;
const PROBE_TOLERANCE = 6;

function createContext(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context === null) throw new SaveError("memory");
  return context;
}

/** Some privacy settings hand a page noise instead of the pixels it drew. */
function assertCanvasCanBeRead(): void {
  const context = createContext(PROBE_SIZE, PROBE_SIZE);
  context.fillStyle = `rgb(${PROBE_COLOUR.join(" ")})`;
  context.fillRect(0, 0, PROBE_SIZE, PROBE_SIZE);
  const { data } = context.getImageData(0, 0, PROBE_SIZE, PROBE_SIZE);
  const isChanged = data.some((value, index) => {
    const expected = PROBE_COLOUR[index % 4] ?? 255;
    return Math.abs(value - expected) > PROBE_TOLERANCE;
  });
  if (isChanged) throw new SaveError("blocked");
}

export type CardToSave = { hanger: HTMLElement; ratio: Ratio; fontId: QuranFontId; picture: CardPicture; ayahs: Ayah[]; surahNameArabic: string };

/** The preview is the card at its real size, made smaller by the hanger. It is measured with that taken away. */
function atFullSize<Result>(hanger: HTMLElement, measure: (card: HTMLElement) => Result): Result {
  const card = hanger.firstElementChild;
  if (!(card instanceof HTMLElement)) throw new SaveError("unknown");
  const { transform } = hanger.style;
  hanger.style.transform = "none";
  try {
    return measure(card);
  } finally {
    hanger.style.transform = transform;
  }
}

/** Safari only draws text in the right language on a canvas that is on the page. */
async function onPageCanvas<Result>(width: number, height: number, draw: (context: CanvasRenderingContext2D) => Result | Promise<Result>): Promise<Result> {
  const context = createContext(width, height);
  const { canvas } = context;
  canvas.hidden = true;
  canvas.className = "ph-no-capture";
  document.body.append(canvas);
  try {
    return await draw(context);
  } finally {
    canvas.remove();
  }
}

function paint(context: CanvasRenderingContext2D, { hanger, picture, ayahs, surahNameArabic }: CardToSave): void {
  try {
    atFullSize(hanger, (card) => {
      if (!hasCardText(card, ayahs, surahNameArabic)) throw new SaveError("changed");
      if (isCardOverflowing()) throw new SaveError("too-long");
      paintCard(context, card, picture);
    });
  } catch (error) {
    throw error instanceof CardPaintError ? new SaveError("text") : error;
  }
}

export async function drawPhoto(card: CardToSave): Promise<Blob> {
  const { width, height } = OUTPUT_SIZES[card.ratio];
  assertCanvasCanBeRead();
  const isTextRight = await onPageCanvas(PROBE_SIZE, PROBE_SIZE, (context) => isShapedCorrectly(context, card.fontId));
  if (!isTextRight) throw new SaveError("text");
  return onPageCanvas(width, height, async (context) => {
    paint(context, card);
    const photo = await new Promise<Blob | null>((resolve) => context.canvas.toBlob(resolve, PNG));
    if (photo === null) throw new SaveError("memory");
    return photo;
  });
}

function download(photo: Blob, name: string): void {
  const url = URL.createObjectURL(photo);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.className = "ph-no-capture";
  document.body.append(link);
  link.click();
  link.remove();
  // Safari reads the file after the click has returned.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function errorName(error: unknown): string {
  return error instanceof Error ? error.name : "";
}

/** Returns how the photo was handed over, or null when the person closed the share sheet. */
export async function handOver(photo: Blob, name: string): Promise<SaveWay | null> {
  const share = { files: [new File([photo], name, { type: PNG })] };
  if (!isAppleTouchDevice() || navigator.canShare?.(share) !== true) {
    download(photo, name);
    return "download";
  }
  try {
    await navigator.share(share);
    return "share";
  } catch (error) {
    if (errorName(error) === "AbortError") return null;
    // The tap is too long ago for Safari. The photo is kept, so the next tap shares it at once.
    if (errorName(error) === "NotAllowedError") throw new SaveError("again");
    throw error;
  }
}
