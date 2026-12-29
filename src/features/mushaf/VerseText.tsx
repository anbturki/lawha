import { ayahEndMarker } from "@/domain/arabic-digits";
import { SURAH_TITLE_FONT, surahTitle } from "@/domain/surah-title";
import type { Ayah } from "@/quran/store";

type HeadingProps = { name: string; bismillah: string | undefined };

export function SurahHeading({ name, bismillah }: HeadingProps) {
  return (
    <div className="flex flex-col items-center gap-1 pt-4 pb-2 text-center">
      <h2 className="text-4xl leading-[1.8]" style={{ fontFamily: SURAH_TITLE_FONT }}>
        {surahTitle(name)}
      </h2>
      {bismillah === undefined ? null : <p>{bismillah}</p>}
    </div>
  );
}

type LinkProps = { ayah: Ayah; href: string; isOpen: boolean; onOpen: () => void };

export function VerseLink({ ayah, href, isOpen, onOpen }: LinkProps) {
  return (
    <a
      href={href}
      aria-label={`Make a post from verse ${ayah.key}`}
      aria-current={isOpen ? "true" : undefined}
      className="rounded-md px-0.5 [box-decoration-break:clone] hover:bg-accent focus-visible:bg-accent aria-[current]:bg-accent"
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        onOpen();
      }}
    >
      {ayah.textUthmani} <span className="text-marker">{ayahEndMarker(ayah.number)}</span>{" "}
    </a>
  );
}
