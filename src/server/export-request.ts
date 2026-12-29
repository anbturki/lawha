import { z } from "zod";
import { EXPORT_KIND } from "@/domain/constants";
import { DISPLAY_MODES } from "@/domain/display-mode";
import { renderRequestSchema } from "./render-request";

export const exportBodySchema = renderRequestSchema.extend({
  kind: z.enum([EXPORT_KIND.photo, EXPORT_KIND.video]),
  display: z.enum(DISPLAY_MODES).optional(),
  rightsConfirmed: z.boolean().optional(),
});

export type ExportBody = z.infer<typeof exportBodySchema>;
