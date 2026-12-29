import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Background } from "@/backgrounds/catalogue";
import { MushafView } from "@/features/mushaf/MushafView";
import { PAGE_COUNT } from "@/quran/tanzil";
import { loadMushafPage, loadSurahs } from "@/server/data";
import { logger } from "@/server/logger";
import { getPublicConfig } from "@/server/public-config";
import { getBackgroundStore } from "@/server/services";

async function photosOrNone(): Promise<Background[]> {
  try {
    return await getBackgroundStore().list();
  } catch (error) {
    logger.warn({ err: error }, "the backgrounds folder cannot be read, showing the page without photos");
    return [];
  }
}

async function MushafRoute({ params }: { params: Promise<{ page: string }> }) {
  const { page: rawPage } = await params;
  const page = Number(rawPage);
  if (!Number.isInteger(page) || page < 1 || page > PAGE_COUNT) notFound();

  const [ayahs, surahs, photos, config] = await Promise.all([loadMushafPage(page), loadSurahs(), photosOrNone(), getPublicConfig()]);
  return <MushafView key={page} page={page} pageCount={PAGE_COUNT} ayahs={ayahs} surahs={surahs} photos={photos} config={config} />;
}

export default function MushafPageRoute(props: PageProps<"/mushaf/[page]">) {
  return (
    <Suspense fallback={<div className="flex h-full items-center justify-center text-muted-foreground">Loading the page</div>}>
      <MushafRoute params={props.params} />
    </Suspense>
  );
}
