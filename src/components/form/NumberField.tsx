"use client";

import { MinusIcon, PlusIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

type Props = { label: string; value: number; min: number; max: number; onChange: (next: number) => void };

export function NumberField({ label, value, min, max, onChange }: Props) {
  const [draft, setDraft] = useState<string | null>(null);

  function commit() {
    if (draft === null) return;
    const typed = Number(draft);
    if (draft.trim() !== "" && Number.isInteger(typed)) onChange(typed);
    setDraft(null);
  }

  return (
    <div className="flex h-10 min-w-0 items-center rounded-lg border bg-card focus-within:border-ring">
      <Button variant="ghost" size="icon" className="size-9 shrink-0" aria-label={`${label}: one less`} disabled={value <= min} onClick={() => onChange(value - 1)}>
        <MinusIcon />
      </Button>
      <input
        aria-label={label}
        inputMode="numeric"
        className="w-full min-w-0 bg-transparent text-center text-sm font-medium tabular-nums outline-none"
        value={draft ?? String(value)}
        onChange={(event) => setDraft(event.target.value)}
        onFocus={(event) => event.target.select()}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
        }}
      />
      <Button variant="ghost" size="icon" className="size-9 shrink-0" aria-label={`${label}: one more`} disabled={value >= max} onClick={() => onChange(value + 1)}>
        <PlusIcon />
      </Button>
    </div>
  );
}
