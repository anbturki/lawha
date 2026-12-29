import { z } from "zod";
import { isBackgroundId } from "@/backgrounds/catalogue";
import { DIM_LEVEL_NAMES, RATIOS } from "@/domain/constants";
import { QURAN_FONTS } from "@/domain/fonts";
import { RECITER_IDS } from "@/reciters/constants";

export const renderRequestSchema = z.object({
  surah: z.number().int().min(1).max(114),
  from: z.number().int().min(1),
  to: z.number().int().min(1),
  ratio: z.enum(RATIOS),
  reciterId: z.enum(RECITER_IDS).nullable(),
  backgroundId: z.string().refine(isBackgroundId),
  dim: z.enum(DIM_LEVEL_NAMES),
  showBrand: z.boolean(),
  fontId: z.enum(QURAN_FONTS),
  ayahNumber: z.number().int().min(1).optional(),
  visibleLines: z.number().int().min(0).optional(),
  activeNumber: z.number().int().min(1).optional(),
});

export type RenderRequest = z.infer<typeof renderRequestSchema>;

const FLAG_ON = "1";
const FLAG_OFF = "0";

function setOptionalNumber(params: URLSearchParams, name: string, value: number | undefined) {
  if (value !== undefined) params.set(name, String(value));
}

function readOptionalNumber(params: URLSearchParams, name: string): number | undefined {
  const raw = params.get(name);
  return raw === null ? undefined : Number(raw);
}

export function toSearchParams(request: RenderRequest): URLSearchParams {
  const params = new URLSearchParams({
    surah: String(request.surah),
    from: String(request.from),
    to: String(request.to),
    ratio: request.ratio,
    dim: request.dim,
    font: request.fontId,
    background: request.backgroundId,
    brand: request.showBrand ? FLAG_ON : FLAG_OFF,
  });
  if (request.reciterId !== null) params.set("reciter", request.reciterId);
  setOptionalNumber(params, "ayah", request.ayahNumber);
  setOptionalNumber(params, "visible", request.visibleLines);
  setOptionalNumber(params, "active", request.activeNumber);
  return params;
}

export function fromSearchParams(params: URLSearchParams): RenderRequest | null {
  const parsed = renderRequestSchema.safeParse({
    surah: Number(params.get("surah")),
    from: Number(params.get("from")),
    to: Number(params.get("to")),
    ratio: params.get("ratio"),
    reciterId: params.get("reciter"),
    backgroundId: params.get("background"),
    dim: params.get("dim"),
    showBrand: params.get("brand") === FLAG_ON,
    fontId: params.get("font"),
    ayahNumber: readOptionalNumber(params, "ayah"),
    visibleLines: readOptionalNumber(params, "visible"),
    activeNumber: readOptionalNumber(params, "active"),
  });
  return parsed.success ? parsed.data : null;
}
