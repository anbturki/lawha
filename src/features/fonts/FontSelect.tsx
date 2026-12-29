"use client";

import { OptionSelect, type SelectOption } from "@/components/form/OptionSelect";
import { cn } from "@/lib/utils";
import { FONT_SAMPLE, QURAN_FONTS, QURAN_FONT_FACES, isQuranFontId, quranFontFamily, type QuranFontId } from "@/domain/fonts";

type Props = {
  value: QuranFontId;
  onChange: (id: QuranFontId) => void;
  className?: string;
};

const options: SelectOption[] = QURAN_FONTS.map((id) => ({ value: id, label: QURAN_FONT_FACES[id].label }));

function FontRow({ option }: { option: SelectOption }) {
  const family = isQuranFontId(option.value) ? quranFontFamily(option.value) : undefined;
  return (
    <span className="flex w-full items-center justify-between gap-6">
      <span>{option.label}</span>
      <span dir="rtl" lang="ar" className="py-1 text-lg leading-[1.9]" style={{ fontFamily: family }}>
        {FONT_SAMPLE}
      </span>
    </span>
  );
}

export function FontSelect({ value, onChange, className }: Props) {
  return (
    <OptionSelect
      options={options}
      value={value}
      ariaLabel="Quran font"
      className={cn("data-[size=default]:h-12", className)}
      renderOption={(option) => <FontRow option={option} />}
      onChange={(next) => {
        if (isQuranFontId(next)) onChange(next);
      }}
    />
  );
}
