import { drawBackground, isBuiltInBackground } from "@/backgrounds/built-in";
import type { StoredImage } from "@/backgrounds/store";
import { isRatio } from "@/domain/constants";
import { getBackgroundStore } from "@/server/services";

const SVG_TYPE = "image/svg+xml";
const DEFAULT_SHAPE = "9:16";

function builtInImage(id: string, shape: string | null): StoredImage | null {
  if (!isBuiltInBackground(id)) return null;
  const svg = drawBackground(id, isRatio(shape) ? shape : DEFAULT_SHAPE);
  return { bytes: new TextEncoder().encode(svg), contentType: SVG_TYPE };
}

export async function GET(request: Request, context: RouteContext<"/api/backgrounds/[id]">) {
  const { id } = await context.params;
  const shape = new URL(request.url).searchParams.get("shape");
  try {
    const image = builtInImage(id, shape) ?? (await getBackgroundStore().read(id));
    return new Response(Buffer.from(image.bytes), { headers: { "content-type": image.contentType, "cache-control": "private, max-age=3600" } });
  } catch {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
}
