import { OUTPUT_SIZES, RATIOS } from "@/domain/constants";
import { LIGHT_INK } from "@/backgrounds/built-in";

export type OwnPhoto = { url: string; canvas: HTMLCanvasElement };

export const PHOTO_INK = { ink: LIGHT_INK, onLight: false };

const PHOTO_PROBLEMS = {
  notPhoto: "This file is not a photo. Choose a JPEG, PNG or WebP file.",
  heic: "This browser cannot open HEIC photos. Save the photo as JPEG first, or use Safari.",
  tooLarge: "This photo is too large. Choose one under 100 megapixels and 60 MB.",
  unreadable: "This photo could not be opened. It may be damaged. Choose another one.",
} as const;

export class OwnPhotoError extends Error {
  constructor(problem: keyof typeof PHOTO_PROBLEMS) {
    super(PHOTO_PROBLEMS[problem]);
    this.name = "OwnPhotoError";
  }
}

const MAX_BYTES = 60 * 1024 * 1024;
const MAX_PIXELS = 100_000_000;
/** An older iPhone refuses a canvas with more pixels than this. */
const MAX_KEPT_PIXELS = 4096 * 4096;
const PREVIEW_QUALITY = 0.92;

const HEIC_NAME = /\.(heic|heif)$/i;
const HEIC_TYPE = /^image\/hei[cf]/;

function isHeic(file: File): boolean {
  return HEIC_TYPE.test(file.type) || HEIC_NAME.test(file.name);
}

function assertPhoto(file: File): void {
  const isDrawing = file.type === "image/svg+xml";
  if (!isHeic(file) && (!file.type.startsWith("image/") || isDrawing)) throw new OwnPhotoError("notPhoto");
  if (file.size > MAX_BYTES) throw new OwnPhotoError("tooLarge");
}

/** The smallest size that still fills every shape without being drawn larger than the photo is. */
function keptScale(width: number, height: number): number {
  const fill = Math.max(...RATIOS.map((ratio) => Math.max(OUTPUT_SIZES[ratio].width / width, OUTPUT_SIZES[ratio].height / height)));
  return Math.min(1, fill, Math.sqrt(MAX_KEPT_PIXELS / (width * height)));
}

async function openImage(url: string, file: File): Promise<HTMLImageElement> {
  const image = new Image();
  const unreadable = new OwnPhotoError(isHeic(file) ? "heic" : "unreadable");
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(unreadable);
    image.src = url;
  });
  // Known before the pixels are unpacked, which could take gigabytes.
  if (image.naturalWidth * image.naturalHeight > MAX_PIXELS) throw new OwnPhotoError("tooLarge");
  await image.decode().catch(() => {
    throw unreadable;
  });
  return image;
}

/** Redraws the photo, which turns it the right way up and leaves its location and camera details behind. */
function redraw(image: HTMLImageElement): HTMLCanvasElement {
  const { naturalWidth, naturalHeight } = image;
  const scale = keptScale(naturalWidth, naturalHeight);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(naturalHeight * scale));
  const context = canvas.getContext("2d");
  if (context === null) throw new OwnPhotoError("unreadable");
  // A see-through photo would otherwise be black in the preview and see-through in the export.
  context.fillStyle = "#000";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function openOwnPhoto(file: File): Promise<OwnPhoto> {
  assertPhoto(file);
  const original = URL.createObjectURL(file);
  try {
    const canvas = redraw(await openImage(original, file));
    const preview = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", PREVIEW_QUALITY));
    if (preview === null) throw new OwnPhotoError("unreadable");
    return { url: URL.createObjectURL(preview), canvas };
  } finally {
    URL.revokeObjectURL(original);
  }
}
