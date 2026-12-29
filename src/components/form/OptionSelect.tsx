"use client";

import type { ReactNode } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type SelectOption = { value: string; label: string };

type Props = {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  renderOption?: (option: SelectOption) => ReactNode;
  className?: string;
};

const TRIGGER_CLASS = "w-full rounded-lg bg-card px-3 text-sm focus-visible:ring-0 data-[size=default]:h-10";
const MENU_CLASS = "w-max min-w-(--anchor-width) max-w-(--available-width) rounded-xl p-1.5";
const ITEM_CLASS = "min-h-10 gap-3 rounded-lg py-1.5 pr-9 pl-3 text-sm";
const MENU_GAP = 6;

export function OptionSelect({ options, value, onChange, ariaLabel, renderOption, className }: Props) {
  const render = renderOption ?? ((option: SelectOption) => option.label);

  return (
    <Select
      items={options}
      value={value}
      onValueChange={(next) => {
        if (next !== null) onChange(next);
      }}
    >
      <SelectTrigger className={cn(TRIGGER_CLASS, className)} aria-label={ariaLabel}>
        <SelectValue>
          {(selected) => {
            const option = options.find((candidate) => candidate.value === selected);
            return option === undefined ? null : render(option);
          }}
        </SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} align="start" sideOffset={MENU_GAP} className={MENU_CLASS}>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value} className={ITEM_CLASS}>
            {render(option)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
