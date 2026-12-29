import type { OutputSize } from "@/domain/constants";

export type Point = [number, number];
export type Random = () => number;

/** Mulberry32: the same seed always gives the same drawing. */
export function createRandom(seed: number): Random {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

function at([x, y]: Point): string {
  return `${x.toFixed(1)} ${y.toFixed(1)}`;
}

function between(a: Point, b: Point): Point {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
}

export function polygon(points: Point[], isSmooth = false): string {
  const [first] = points;
  if (first === undefined) return "";
  if (!isSmooth) return `M${points.map(at).join("L")}Z`;
  const last = points[points.length - 1] ?? first;
  const curves = points.map((point, index) => `Q${at(point)} ${at(between(point, points[index + 1] ?? first))}`);
  return `M${at(between(last, first))}${curves.join("")}Z`;
}

/** A star whose edges are those of two overlapping regular shapes. */
export function star(center: Point, radius: number, tips: number): string {
  const inner = (radius * Math.cos((2 * Math.PI) / tips)) / Math.cos(Math.PI / tips);
  const points = Array.from({ length: tips * 2 }, (_, index): Point => {
    const angle = (index * Math.PI) / tips;
    const reach = index % 2 === 0 ? radius : inner;
    return [center[0] + Math.cos(angle) * reach, center[1] + Math.sin(angle) * reach];
  });
  return polygon(points);
}

/** A soft hill line across the picture, filled down to the bottom edge. */
export function drift(random: Random, size: OutputSize, top: number, swing: number): string {
  const steps = 7;
  const phase = random() * Math.PI * 2;
  const points = Array.from({ length: steps + 1 }, (_, index): Point => {
    const wave = Math.sin(phase + index * 1.1) + (random() - 0.5) * 0.8;
    return [(size.width * index) / steps, top + wave * swing];
  });
  const curves = points.slice(1).map((point, index) => `Q${at(points[index] ?? point)} ${at(between(points[index] ?? point, point))}`);
  const start = points[0] ?? [0, top];
  const end = points[points.length - 1] ?? [size.width, top];
  return `M${at(start)}${curves.join("")}L${at(end)}L${size.width} ${size.height}L0 ${size.height}Z`;
}
