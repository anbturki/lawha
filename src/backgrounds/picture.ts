import sharp from "sharp";

const ACCEPTED_FORMATS = ["png", "jpeg", "webp"];
const MAX_PIXELS = 100_000_000;
const WEBP_QUALITY = 90;

export class ImageRejectedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImageRejectedError";
  }
}

/** Reads every pixel, so a file that only starts like a picture is refused. Photo data such as the place is left out. */
export async function toStoredPicture(bytes: Uint8Array, box: { width: number; height: number }): Promise<Uint8Array> {
  try {
    const image = sharp(bytes, { limitInputPixels: MAX_PIXELS, failOn: "error" });
    const { format } = await image.metadata();
    if (!ACCEPTED_FORMATS.includes(format)) throw new Error(`format ${format}`);
    return await image.rotate().resize({ ...box, fit: "inside", withoutEnlargement: true }).webp({ quality: WEBP_QUALITY }).toBuffer();
  } catch {
    throw new ImageRejectedError("This file is not a readable PNG, JPEG or WebP picture");
  }
}
