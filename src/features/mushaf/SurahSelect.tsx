"use client";

import { OptionSelect } from "@/components/form/OptionSelect";
import type { Surah } from "@/quran/store";

type Props = { surahs: Surah[]; value: number; onChange: (surah: Surah) => void };

export function SurahSelect({ surahs, value, onChange }: Props) {
  return (
    <OptionSelect
      options={surahs.map((surah) => ({ value: String(surah.number), label: `${surah.number}. ${surah.nameSimple}` }))}
      value={String(value)}
      ariaLabel="Surah"
      className="w-44"
      onChange={(next) => {
        const surah = surahs.find(({ number }) => String(number) === next);
        if (surah !== undefined) onChange(surah);
      }}
    />
  );
}
