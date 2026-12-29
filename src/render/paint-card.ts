import { groupMarksWithWords } from "@/domain/mark-groups";
import { setShapedFont } from "./shaping";

/** The canvas and the page disagree about a word, so the picture cannot be trusted. */
export class CardPaintError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CardPaintError";
  }
}

export type CardPicture = { source: CanvasImageSource; width: number; height: number };
export type PaintedCard = { words: number; widestGap: number };

type Point = { x: number; y: number };

const TRANSPARENT = "rgba(0, 0, 0, 0)";
// Safari reports the edges of a word in whole pixels.
const WIDTH_TOLERANCE_PX = 3;
// Safari counts the width of a pause mark that takes no room, which leaves a gap beside the word on the page.
const PAUSE_MARK_GAP_EM = 0.3;

function opacityOf(element: Element, card: HTMLElement): number {
  const own = Number(getComputedStyle(element).opacity);
  if (element === card || element.parentElement === null) return own;
  return own * opacityOf(element.parentElement, card);
}

function paintPicture(context: CanvasRenderingContext2D, picture: CardPicture, width: number, height: number): void {
  const zoom = Math.max(width / picture.width, height / picture.height);
  const drawnWidth = picture.width * zoom;
  const drawnHeight = picture.height * zoom;
  context.drawImage(picture.source, (width - drawnWidth) / 2, (height - drawnHeight) / 2, drawnWidth, drawnHeight);
}

function paintBox(context: CanvasRenderingContext2D, element: HTMLElement, origin: Point): void {
  const style = getComputedStyle(element);
  const box = element.getBoundingClientRect();
  const centerX = box.left - origin.x + box.width / 2;
  const centerY = box.top - origin.y + box.height / 2;

  if (element.dataset.seal !== undefined) {
    const ring = parseFloat(style.borderTopWidth);
    context.strokeStyle = style.color;
    context.lineWidth = ring;
    context.beginPath();
    context.arc(centerX, centerY, (box.width - ring) / 2, 0, Math.PI * 2);
    context.stroke();
    return;
  }
  if (style.backgroundColor === TRANSPARENT) return;
  context.fillStyle = style.backgroundColor;
  if (style.transform === "none") {
    const left = Math.round(box.left - origin.x);
    const top = Math.round(box.top - origin.y);
    context.fillRect(left, top, Math.round(box.right - origin.x) - left, Math.round(box.bottom - origin.y) - top);
    return;
  }
  const { a, b, c, d } = new DOMMatrix(style.transform);
  context.save();
  context.translate(centerX, centerY);
  context.transform(a, b, c, d, 0, 0);
  context.fillRect(-element.offsetWidth / 2, -element.offsetHeight / 2, element.offsetWidth, element.offsetHeight);
  context.restore();
}

/** Draws each word where the browser put it. Returns the largest difference in width between the page and the canvas. */
function paintText(context: CanvasRenderingContext2D, node: Text, parent: HTMLElement, origin: Point): PaintedCard {
  const style = getComputedStyle(parent);
  const rightToLeft = style.direction === "rtl";
  context.fillStyle = style.color;
  const language = parent.closest<HTMLElement>("[lang]")?.lang ?? "";
  setShapedFont(context, `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`, language);
  context.direction = rightToLeft ? "rtl" : "ltr";
  context.textAlign = rightToLeft ? "right" : "left";
  context.textBaseline = "alphabetic";

  const range = document.createRange();
  const painted: PaintedCard = { words: 0, widestGap: 0 };
  let start = 0;
  for (const word of groupMarksWithWords(node.data)) {
    const end = start + word.length;
    if (word.trim() !== "") {
      range.setStart(node, start);
      range.setEnd(node, end);
      const box = range.getBoundingClientRect();
      const metrics = context.measureText(word);
      const missing = box.width - metrics.width;
      const allowed = word.includes(" ") ? parseFloat(style.fontSize) * PAUSE_MARK_GAP_EM : WIDTH_TOLERANCE_PX;
      if (missing > allowed || missing < -WIDTH_TOLERANCE_PX) {
        throw new CardPaintError(`A word is ${box.width.toFixed(1)} wide on the page and ${metrics.width.toFixed(1)} in the picture.`);
      }
      const ascent = metrics.fontBoundingBoxAscent;
      const spare = box.height - ascent - metrics.fontBoundingBoxDescent;
      const x = (rightToLeft ? box.right - missing / 2 : box.left + missing / 2) - origin.x;
      context.fillText(word, x, box.top - origin.y + spare / 2 + ascent);
      painted.words += 1;
      painted.widestGap = Math.max(painted.widestGap, Math.abs(missing));
    }
    start = end + 1;
  }
  return painted;
}

/**
 * Copies a `ShareCard` that is on the page at scale 1 onto a canvas of the same size. The browser has already
 * joined the letters, broken the lines and placed the words; this only repeats what it did. The canvas has to be on the page too.
 */
export function paintCard(context: CanvasRenderingContext2D, card: HTMLElement, picture: CardPicture): PaintedCard {
  const box = card.getBoundingClientRect();
  const origin = { x: box.left, y: box.top };
  const total: PaintedCard = { words: 0, widestGap: 0 };
  paintPicture(context, picture, card.offsetWidth, card.offsetHeight);

  const walker = document.createTreeWalker(card, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    if (node instanceof HTMLElement) {
      context.globalAlpha = opacityOf(node, card);
      paintBox(context, node, origin);
    }
    const parent = node.parentElement;
    if (node instanceof Text && parent !== null) {
      context.globalAlpha = opacityOf(parent, card);
      const painted = paintText(context, node, parent, origin);
      total.words += painted.words;
      total.widestGap = Math.max(total.widestGap, painted.widestGap);
    }
  }
  context.globalAlpha = 1;
  return total;
}
