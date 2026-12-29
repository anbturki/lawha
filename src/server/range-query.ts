import { z } from "zod";
import type { AyahRange } from "@/domain/range";

const rangeQuerySchema = z.object({
  surah: z.coerce.number().int().min(1).max(114),
  from: z.coerce.number().int().min(1),
  to: z.coerce.number().int().min(1),
});

export function parseRangeQuery(params: URLSearchParams): AyahRange | null {
  const parsed = rangeQuerySchema.safeParse(Object.fromEntries(params));
  return parsed.success ? parsed.data : null;
}
