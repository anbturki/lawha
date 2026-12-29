import type { StaticImageData } from "next/image";
import dunes from "../../../docs/screenshots/export-dunes.webp";
import khatam from "../../../docs/screenshots/export-khatam.webp";
import marbling from "../../../docs/screenshots/export-4x5.webp";
import orpiment from "../../../docs/screenshots/export-9x16.webp";
import paper from "../../../docs/screenshots/export-1x1.webp";
import stars from "../../../docs/screenshots/export-stars.webp";

export type Picture = { id: string; image: StaticImageData; alt: string };

export const PICTURES: Picture[] = [
  { id: "orpiment", image: orpiment, alt: "Ash-Sharh 94:5-6 in yellow on a soot black panel with a ruled border, 9:16" },
  { id: "marbling", image: marbling, alt: "Al-Baqarah 2:152 in white on a dark panel framed with marbled paper, 4:5" },
  { id: "dunes", image: dunes, alt: "Ar-Rahman 55:26-27 in white over dunes at dusk, 9:16" },
  { id: "paper", image: paper, alt: "Al-Ikhlas 112:1-4 in black on pale green paper with a gold border, 1:1" },
  { id: "stars", image: stars, alt: "An-Nur 24:35, a long verse, in white on a night sky, 9:16" },
  { id: "khatam", image: khatam, alt: "Ar-Ra'd 13:28 in white on a pattern of eight-pointed stars, 4:5" },
];
