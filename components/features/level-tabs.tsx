"use client";

import { LEVELS, type JlptLevel } from "@/types/content";
import { cn } from "@/lib/utils";

export function Tabs<T extends string>({
  options, value, onChange, label,
}: { options: readonly T[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o}
          role="tab"
          aria-selected={o === value}
          onClick={() => onChange(o)}
          className={cn(
            "min-h-10 rounded-md border px-3.5 text-sm",
            o === value ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface hover:bg-paper",
          )}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

export const LevelTabs = (p: { value: JlptLevel; onChange: (l: JlptLevel) => void }) => (
  <Tabs options={LEVELS} value={p.value} onChange={p.onChange} label="JLPT level" />
);
