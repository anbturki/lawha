import { fitFontSize } from "@/domain/card-layout";
import { EXPORT_KIND } from "@/domain/constants";
import { ONE_AT_A_TIME } from "@/domain/display-mode";
import { clampRange, isRangeAllowed, rangeLength, type AyahRange } from "@/domain/range";
import { loadAyahs, loadSurah } from "@/server/data";
import { exportPhoto } from "@/server/export-photo";
import { exportBodySchema, type ExportBody } from "@/server/export-request";
import { failureResponse } from "@/server/failures";
import { isTrustedRequest } from "@/server/origin-guard";
import { loadRecitation } from "@/server/recitation";
import type { RenderRequest } from "@/server/render-request";
import { getSettings } from "@/server/settings";
import { createSlots } from "@/server/slots";
import { exportVideo } from "@/server/video/export-video";

const FILE_PREFIX = "quran";
const PHOTOS_AT_ONCE = 2;
const CLIENT_LEFT = 499;

const withPhotoSlot = createSlots(PHOTOS_AT_ONCE, "Other photos are being made. Try again in a moment.");
const withVideoSlot = createSlots(1, "Another video is being made. Try again when it is done.");

function reject(error: string, status: number): Response {
  return Response.json({ error }, { status });
}

async function readBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function fileName(range: AyahRange, ratio: string, extension: string): string {
  return `${FILE_PREFIX}-${range.surah}-${range.from}-${range.to}-${ratio.replace(":", "x")}.${extension}`;
}

function download(bytes: Uint8Array, contentType: string, name: string): Response {
  return new Response(Buffer.from(bytes), { headers: { "content-type": contentType, "content-disposition": `attachment; filename="${name}"` } });
}

async function photoResponse(request: RenderRequest, range: AyahRange): Promise<Response> {
  fitFontSize({ ratio: request.ratio, fontId: request.fontId, verses: await loadAyahs(range), hasReciter: false });
  const png = await withPhotoSlot(() => exportPhoto({ ...request, reciterId: null }));
  return download(png, "image/png", fileName(range, request.ratio, "png"));
}

async function videoResponse(body: ExportBody, request: RenderRequest, range: AyahRange, signal: AbortSignal): Promise<Response> {
  const { reciterId } = request;
  if (body.rightsConfirmed !== true) return reject("Confirm that you may use this recitation.", 409);
  if (reciterId === null) return reject("Choose a reciter for the video.", 400);
  const video = await withVideoSlot(async () => {
    const { ayahs, audio } = await loadRecitation(reciterId, range);
    return exportVideo({ request, display: body.display ?? ONE_AT_A_TIME, ayahs, audio, signal });
  });
  return download(video, "video/mp4", fileName(range, request.ratio, "mp4"));
}

export async function POST(request: Request) {
  if (!isTrustedRequest(request, getSettings().port)) return reject("Forbidden", 403);
  const parsed = exportBodySchema.safeParse(await readBody(request));
  if (!parsed.success) return reject("The export request is not valid.", 400);
  const body = parsed.data;

  try {
    const { maxVerses } = getSettings();
    const { versesCount } = await loadSurah(body.surah);
    const range = clampRange(body, versesCount);
    if (!isRangeAllowed(range, versesCount, maxVerses)) {
      return reject(`${rangeLength(range)} verses are too many for one export. The limit is ${maxVerses}.`, 422);
    }
    const renderRequest: RenderRequest = {
      ...range,
      ratio: body.ratio,
      reciterId: body.reciterId,
      backgroundId: body.backgroundId,
      dim: body.dim,
      showBrand: body.showBrand,
      fontId: body.fontId,
    };
    if (body.kind === EXPORT_KIND.photo) return await photoResponse(renderRequest, range);
    return await videoResponse(body, renderRequest, range, request.signal);
  } catch (error) {
    if (request.signal.aborted) return new Response(null, { status: CLIENT_LEFT });
    return failureResponse(error, "The export failed. The terminal shows why.");
  }
}
