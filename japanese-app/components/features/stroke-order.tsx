"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useData } from "@/hooks/use-data";
import { loadStrokes } from "@/lib/japanese-data/loaders";

/** Animated stroke order from KanjiVG paths (CC BY-SA 3.0). */
export function StrokeOrder({ char, size = 200 }: { char: string; size?: number }) {
  const { data, error } = useData(loadStrokes);
  const [run, setRun] = useState(0);
  const paths = data?.[char];

  if (error) return <p className="text-sm text-warn">Stroke data could not be loaded.</p>;
  if (data && !paths) return <p className="text-sm text-muted">No stroke data for this character.</p>;
  if (!paths) return <div style={{ width: size, height: size }} aria-busy />;

  return (
    <div className="space-y-2">
      <svg
        key={run}
        viewBox="0 0 109 109"
        width={size}
        height={size}
        role="img"
        aria-label={`Stroke order of ${char}, ${paths.length} strokes`}
        className="rounded-md border border-line bg-surface"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={3.5}
      >
        {paths.map((d, i) => (
          <path key={`g${i}`} d={d} stroke="var(--color-line)" />
        ))}
        {paths.map((d, i) => (
          <path
            key={i}
            d={d}
            pathLength={1}
            stroke="var(--color-ink)"
            strokeDasharray="1"
            style={{ animation: `stroke-draw 0.7s ease ${i * 0.75}s backwards` }}
          />
        ))}
      </svg>
      <Button variant="outline" onClick={() => setRun((r) => r + 1)}>
        <RotateCcw size={16} /> Replay ({paths.length} strokes)
      </Button>
    </div>
  );
}
