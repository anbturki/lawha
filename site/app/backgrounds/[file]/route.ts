import { notFound } from "next/navigation";
import { BUILT_IN_BACKGROUNDS, drawBackground } from "@/backgrounds/built-in";
import { RATIOS } from "@/domain/constants";
import { backgroundFile } from "~/lib/backgrounds";

export const dynamic = "force-static";
export const dynamicParams = false;

const DRAWINGS = BUILT_IN_BACKGROUNDS.flatMap((id) => RATIOS.map((ratio) => ({ id, ratio, file: backgroundFile(id, ratio) })));

export async function GET(_request: Request, { params }: RouteContext<"/backgrounds/[file]">) {
  const { file } = await params;
  const drawing = DRAWINGS.find((candidate) => candidate.file === file);
  if (drawing === undefined) notFound();
  return new Response(drawBackground(drawing.id, drawing.ratio), { headers: { "content-type": "image/svg+xml" } });
}

export function generateStaticParams() {
  return DRAWINGS.map(({ file }) => ({ file }));
}
