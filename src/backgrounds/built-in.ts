import { CARD_BASE_PADDING, cardPadding } from "@/domain/card-layout";
import { OUTPUT_SIZES, type OutputSize, type Ratio } from "@/domain/constants";
import { createRandom, drift, polygon, star, type Point, type Random } from "./drawing";

export const BUILT_IN_BACKGROUNDS = ["orpiment", "marbling", "stars", "dunes", "khatam", "paper"] as const;
export type BuiltInBackgroundId = (typeof BUILT_IN_BACKGROUNDS)[number];

export const DEFAULT_BACKGROUND_ID: BuiltInBackgroundId = "orpiment";

export const LIGHT_INK = "#ffffff";

type Sheet = OutputSize & { top: number; bottom: number };
type Drawing = { label: string; ink: string; onLight: boolean; draw: (sheet: Sheet) => string };

export function isBuiltInBackground(value: string): value is BuiltInBackgroundId {
  return BUILT_IN_BACKGROUNDS.some((id) => id === value);
}

function frame(size: OutputSize, inset: number, width: number, color: string): string {
  return `<rect x="${inset}" y="${inset}" width="${size.width - inset * 2}" height="${size.height - inset * 2}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
}

function corners(size: OutputSize, inset: number): Point[] {
  return [
    [inset, inset],
    [size.width - inset, inset],
    [size.width - inset, size.height - inset],
    [inset, size.height - inset],
  ];
}

/** Yellow ink on soot black with ruled borders, the way large Ottoman calligraphy panels were first written. */
function orpiment(size: OutputSize): string {
  const yellow = "#e9b323";
  const rosettes = corners(size, 44).map((corner) => `<path d="${star(corner, 22, 8)}" fill="${yellow}"/><circle cx="${corner[0]}" cy="${corner[1]}" r="7" fill="#14120f"/>`);
  return [
    `<defs><radialGradient id="g" cx="50%" cy="42%" r="75%"><stop offset="0" stop-color="#26221b"/><stop offset="1" stop-color="#100e0c"/></radialGradient></defs>`,
    `<rect width="100%" height="100%" fill="url(#g)"/>`,
    frame(size, 26, 2, yellow),
    frame(size, 44, 9, yellow),
    frame(size, 60, 2, yellow),
    ...rosettes,
  ].join("");
}

function blob(random: Random, center: Point, radius: number): string {
  const bends = 9;
  const points = Array.from({ length: bends }, (_, index): Point => {
    const angle = (index / bends) * Math.PI * 2;
    const reach = radius * (0.72 + random() * 0.5);
    return [center[0] + Math.cos(angle) * reach, center[1] + Math.sin(angle) * reach];
  });
  return polygon(points, true);
}

/** A dark panel mounted on marbled paper: drops of paint on water, the largest first. */
function marbling(size: OutputSize): string {
  const random = createRandom(41);
  const inks = ["#2f7a73", "#1d4f58", "#e3d9bd", "#2f7a73", "#a63d47", "#d7a63a"];
  const margin = 64;
  const count = 1500;
  const drops = Array.from({ length: count }, (_, index) => {
    const radius = 46 * (1 - index / count) ** 1.3 + 4;
    const ink = inks[Math.floor(random() ** 1.5 * inks.length)] ?? inks[0];
    const center: Point = [random() * size.width, random() * size.height];
    const isHidden = Math.min(center[0], center[1], size.width - center[0], size.height - center[1]) > margin + radius;
    return isHidden ? "" : `<path d="${blob(random, center, radius)}" fill="${ink}" stroke="#0f2a2c" stroke-opacity=".5" stroke-width="1.5"/>`;
  });
  const panel = `<rect x="${margin}" y="${margin}" width="${size.width - margin * 2}" height="${size.height - margin * 2}" fill="#10262a"/>`;
  return `<rect width="100%" height="100%" fill="#1d4f58"/>${drops.join("")}${panel}${frame(size, margin, 5, "#d7a63a")}${frame(size, margin + 11, 1.5, "#d7a63a")}`;
}

/** A speck beside a letter can be read as a dot or a vowel mark, so small shapes stay out of the text. */
function isBesideText([x, y]: Point, { width, height, top, bottom }: Sheet): boolean {
  const room = 12;
  const isAcross = x > CARD_BASE_PADDING - room && x < width - CARD_BASE_PADDING + room;
  return isAcross && y > top - room && y < height - bottom + room;
}

function stars(size: Sheet): string {
  const random = createRandom(7);
  const dots = Array.from({ length: 700 }, () => {
    const bright = random() ** 5;
    const center: Point = [random() * size.width, random() * size.height];
    if (isBesideText(center, size)) return "";
    return `<circle cx="${center[0].toFixed(1)}" cy="${center[1].toFixed(1)}" r="${(0.7 + bright * 2.6).toFixed(2)}" fill="#f4ecd2" fill-opacity="${(0.25 + bright * 0.75).toFixed(2)}"/>`;
  });
  return [
    `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070b1c"/><stop offset=".62" stop-color="#15264d"/><stop offset="1" stop-color="#3d4f79"/></linearGradient></defs>`,
    `<rect width="100%" height="100%" fill="url(#g)"/>`,
    ...dots,
    `<path d="${drift(random, size, size.height * 0.9, 46)}" fill="#0a1022"/>`,
  ].join("");
}

function dunes(size: Sheet): string {
  const moon = Math.min(46, size.top / 2 - 6);
  const random = createRandom(23);
  const slopes = ["#a3543f", "#83403a", "#632f35", "#43222c", "#281620"];
  const layers = slopes.map((color, index) => `<path d="${drift(random, size, size.height * (0.56 + index * 0.095), 70 - index * 6)}" fill="${color}"/>`);
  return [
    `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#25304f"/><stop offset=".34" stop-color="#6b4a62"/><stop offset=".6" stop-color="#c9754d"/></linearGradient></defs>`,
    `<rect width="100%" height="100%" fill="url(#g)"/>`,
    `<circle cx="${size.width * 0.8}" cy="${size.top / 2}" r="${moon}" fill="#f6dfb4" fill-opacity=".85"/>`,
    ...layers,
  ].join("");
}

/** The eight-pointed star made of two squares, repeated so the gaps between stars form crosses. */
function khatam(size: OutputSize): string {
  const tile = 180;
  const middle: Point = [tile / 2, tile / 2];
  const line = `fill="none" stroke="#d9c58a" stroke-opacity=".34" stroke-width="2.5"`;
  return [
    `<defs><pattern id="p" width="${tile}" height="${tile}" patternUnits="userSpaceOnUse" x="${(size.width % tile) / 2}" y="${(size.height % tile) / 2}">`,
    `<rect width="${tile}" height="${tile}" fill="#10403f"/><path d="${star(middle, tile / 2, 8)}" fill="#0b2f33"/>`,
    `<path d="${star(middle, tile / 2, 8)}" ${line}/><path d="${star(middle, tile / 3.4, 8)}" ${line}/></pattern>`,
    `<radialGradient id="v" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="#06201f" stop-opacity=".72"/><stop offset="1" stop-color="#06201f" stop-opacity=".12"/></radialGradient></defs>`,
    `<rect width="100%" height="100%" fill="url(#p)"/><rect width="100%" height="100%" fill="url(#v)"/>`,
  ].join("");
}

function paper(size: Sheet): string {
  const random = createRandom(11);
  const flecks = Array.from({ length: 420 }, () => {
    const x = random() * size.width;
    const y = random() * size.height;
    const turn = random() * 180;
    if (isBesideText([x, y], size)) return "";
    return `<path d="M${x.toFixed(1)} ${y.toFixed(1)}h${(6 + random() * 20).toFixed(1)}" stroke="#8d9a80" stroke-opacity=".3" stroke-width="1.4" transform="rotate(${turn.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
  });
  return [`<rect width="100%" height="100%" fill="#dfe5d6"/>`, ...flecks, frame(size, 34, 2, "#8c2f39"), frame(size, 44, 6, "#b98a1c"), frame(size, 54, 2, "#24504c")].join("");
}

export const BUILT_IN_DRAWINGS: Record<BuiltInBackgroundId, Drawing> = {
  orpiment: { label: "Orpiment", ink: "#f2c13c", onLight: false, draw: orpiment },
  marbling: { label: "Marbling", ink: LIGHT_INK, onLight: false, draw: marbling },
  stars: { label: "Night sky", ink: LIGHT_INK, onLight: false, draw: stars },
  dunes: { label: "Dunes", ink: LIGHT_INK, onLight: false, draw: dunes },
  khatam: { label: "Khatam", ink: "#fbf3da", onLight: false, draw: khatam },
  paper: { label: "Paper", ink: "#1c1a16", onLight: true, draw: paper },
};

export function drawBackground(id: BuiltInBackgroundId, ratio: Ratio): string {
  const { width, height } = OUTPUT_SIZES[ratio];
  const sheet: Sheet = { width, height, ...cardPadding(ratio) };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${BUILT_IN_DRAWINGS[id].draw(sheet)}</svg>`;
}
