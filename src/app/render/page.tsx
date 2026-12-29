import { notFound } from "next/navigation";
import { backgroundUrl, describeBackground } from "@/backgrounds/catalogue";
import { Suspense } from "react";
import { DIM_ALPHAS } from "@/domain/constants";
import { ShareCard } from "@/render/ShareCard";
import { reciterArabicName } from "@/reciters/constants";
import { loadAyahs, loadSurah } from "@/server/data";
import { getBrand } from "@/server/public-config";
import { buildFrameView } from "@/render/frame-view";
import { fromSearchParams } from "@/server/render-request";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function RenderedCard({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string") params.set(key, value);
  }
  const request = fromSearchParams(params);
  if (request === null) notFound();

  const [ayahs, surah, brand] = await Promise.all([
    loadAyahs({ surah: request.surah, from: request.from, to: request.to }),
    loadSurah(request.surah),
    request.showBrand ? getBrand() : null,
  ]);
  const { ink, onLight } = describeBackground(request.backgroundId);
  const view = buildFrameView({
    ayahs,
    ratio: request.ratio,
    fontId: request.fontId,
    ayahNumber: request.ayahNumber ?? null,
    visible: request.visibleLines ?? null,
    activeNumber: request.activeNumber ?? null,
  });
  if (view === null) notFound();

  return (
    <div id="card" style={{ flexShrink: 0, width: "fit-content" }}>
      <ShareCard
        ayahs={view.ayahs}
        surahNameArabic={surah.nameArabic}
        reciterNameArabic={request.reciterId === null ? null : reciterArabicName(request.reciterId)}
        ratio={request.ratio}
        background={{
          imageUrl: backgroundUrl(request.backgroundId, request.ratio),
          dimAlpha: DIM_ALPHAS[request.dim],
          ink,
          onLight,
        }}
        brand={brand}
        fontId={request.fontId}
        activeAyahKey={view.activeAyahKey}
        reveal={view.reveal}
        scale={1}
      />
    </div>
  );
}

export default function RenderPage(props: PageProps<"/render">) {
  return (
    <Suspense fallback={null}>
      <RenderedCard searchParams={props.searchParams} />
    </Suspense>
  );
}
