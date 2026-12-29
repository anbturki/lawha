"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Background } from "@/backgrounds/catalogue";
import { NumberField } from "@/components/form/NumberField";
import { toArabicDigits } from "@/domain/arabic-digits";
import { quranFontFamily } from "@/domain/fonts";
import { EditorDialog } from "@/features/editor/EditorDialog";
import { FontSelect } from "@/features/fonts/FontSelect";
import { useQuranFont } from "@/features/fonts/use-quran-font";
import { pagePath, readChosenSurah, readOpenVerse, surahPath, withOpenVerse } from "@/lib/view-params";
import type { Ayah, Surah } from "@/quran/store";
import type { PublicConfig } from "@/server/public-config";
import { SurahSelect } from "./SurahSelect";
import { SurahHeading, VerseLink } from "./VerseText";

type Props = {
  page: number;
  pageCount: number;
  ayahs: Ayah[];
  surahs: Surah[];
  photos: Background[];
  config: PublicConfig;
};

const CREDIT_LINK = "underline underline-offset-4 hover:text-foreground";

function groupBySurah(ayahs: Ayah[]): Ayah[][] {
  const numbers = [...new Set(ayahs.map((ayah) => ayah.surah))];
  return numbers.map((number) => ayahs.filter((ayah) => ayah.surah === number));
}

function Credits({ hasAudio }: { hasAudio: boolean }) {
  return (
    <p className="text-xs text-muted-foreground">
      Text:{" "}
      <a className={CREDIT_LINK} href="https://tanzil.net" target="_blank" rel="noreferrer">
        Tanzil Project
      </a>
      {hasAudio ? (
        <>
          . Recitations:{" "}
          <a className={CREDIT_LINK} href="https://quran.foundation" target="_blank" rel="noreferrer">
            Quran Foundation
          </a>
        </>
      ) : null}
    </p>
  );
}

export function MushafView({ page, pageCount, ayahs, surahs, photos, config }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [fontId, setFontId] = useQuranFont(config.font);

  const openKey = readOpenVerse(params);
  const selected = ayahs.find((ayah) => ayah.key === openKey);
  const selectedSurah = surahs.find((surah) => surah.number === selected?.surah);
  const groups = groupBySurah(ayahs);
  const chosenSurah = readChosenSurah(params);
  const shownSurah = groups.some(([first]) => first?.surah === chosenSurah) ? chosenSurah : null;
  const chosenSection = useRef<HTMLElement>(null);

  useEffect(() => chosenSection.current?.scrollIntoView(), [shownSurah]);

  function goTo(next: number) {
    router.push(pagePath(Math.min(Math.max(next, 1), pageCount)));
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex items-center justify-between gap-3 bg-secondary px-4 py-2.5 md:px-6">
        <h1 className="flex items-baseline gap-2 text-lg font-semibold tracking-tight">
          Lawha
          <span lang="ar" className="text-xl leading-none text-marker max-sm:hidden" style={{ fontFamily: "'Aref Ruqaa', serif" }}>
            لوحة
          </span>
        </h1>
        <div className="flex items-center gap-2">
          <SurahSelect surahs={surahs} value={shownSurah ?? ayahs[0]?.surah ?? 1} onChange={(surah) => router.push(surahPath(surah.pages[0], surah.number))} />
          <FontSelect value={fontId} onChange={setFontId} className="w-72 max-md:hidden" />
        </div>
      </header>

      <main className="flex min-h-0 flex-1 justify-center overflow-auto px-4 py-6 md:px-6">
        <article className="flex h-fit w-full max-w-3xl flex-col gap-4 pb-6">
          <div dir="rtl" lang="ar" className="flex items-center justify-between text-sm text-muted-foreground">
            <span>الجزء {toArabicDigits(ayahs[0]?.juz ?? 0)}</span>
            <span>الصفحة {toArabicDigits(page)}</span>
          </div>
          <div dir="rtl" lang="ar" className="text-2xl leading-[2.5] md:text-3xl md:leading-[2.6]" style={{ fontFamily: quranFontFamily(fontId) }}>
            {groups.map((group) => {
              const [first] = group;
              const surah = surahs.find((candidate) => candidate.number === first?.surah);
              return (
                <section key={first?.key} ref={first?.surah === shownSurah ? chosenSection : undefined}>
                  {first?.number === 1 && surah !== undefined ? <SurahHeading name={surah.nameArabic} bismillah={first.bismillah} /> : null}
                  <div className="text-justify">
                    {group.map((ayah) => {
                      const href = withOpenVerse(pathname, params, ayah.key);
                      return <VerseLink key={ayah.key} ayah={ayah} href={href} isOpen={ayah.key === openKey} onOpen={() => window.history.pushState(null, "", href)} />;
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </article>
      </main>

      <footer className="flex items-center justify-between gap-3 bg-secondary px-4 py-2 md:px-6">
        <Credits hasAudio={config.hasAudio} />
        <nav className="flex shrink-0 items-center gap-2" aria-label="Page">
          <span className="text-sm text-muted-foreground max-sm:hidden">Page</span>
          <div className="w-36">
            <NumberField label="Page" value={page} min={1} max={pageCount} onChange={goTo} />
          </div>
        </nav>
      </footer>

      {selected !== undefined && selectedSurah !== undefined ? (
        <EditorDialog
          key={selected.key}
          surah={selectedSurah}
          ayah={selected.number}
          config={config}
          initialPhotos={photos}
          fontId={fontId}
          onFontChange={setFontId}
          onClose={() => window.history.pushState(null, "", withOpenVerse(pathname, params, null))}
        />
      ) : null}
    </div>
  );
}
