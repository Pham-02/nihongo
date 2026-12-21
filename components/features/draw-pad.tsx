"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

/**
 * Freehand writing practice. The app does not grade handwriting: trace the faint guide,
 * then compare with the stroke order animation.
 */
export function DrawPad({ guide, size = 260 }: { guide: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [showGuide, setShowGuide] = useState(true);

  useEffect(() => {
    const c = ref.current!;
    const dpr = window.devicePixelRatio || 1;
    c.width = size * dpr;
    c.height = size * dpr;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }, [size, guide]);

  const pos = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const ink = () => getComputedStyle(document.documentElement).getPropertyValue("--color-ink") || "#000";

  function down(e: React.PointerEvent) {
    drawing.current = true;
    ref.current!.setPointerCapture(e.pointerId);
    const ctx = ref.current!.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = ink();
    const { x, y } = pos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 0.01, y);
    ctx.stroke();
  }
  function move(e: React.PointerEvent) {
    if (!drawing.current) return;
    const ctx = ref.current!.getContext("2d");
    if (!ctx) return;
    const { x, y } = pos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  const clear = () => {
    const c = ref.current!;
    c.getContext("2d")?.clearRect(0, 0, size, size);
  };

  return (
    <div className="space-y-2">
      <div
        className="relative rounded-md border border-line bg-surface"
        style={{ width: size, height: size, maxWidth: "100%" }}
      >
        {showGuide && (
          <span
            lang="ja"
            aria-hidden
            className="pointer-events-none absolute inset-0 flex items-center justify-center text-line"
            style={{ fontSize: size * 0.8 }}
          >
            {guide}
          </span>
        )}
        <canvas
          ref={ref}
          aria-label={`Writing area for ${guide}`}
          style={{ width: size, height: size, touchAction: "none", position: "absolute", inset: 0 }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={() => (drawing.current = false)}
          onPointerCancel={() => (drawing.current = false)}
        />
      </div>
      <div className="flex gap-2">
        <Button variant="outline" onClick={clear}>Clear</Button>
        <Button variant="ghost" onClick={() => setShowGuide((s) => !s)}>{showGuide ? "Hide guide" : "Show guide"}</Button>
      </div>
    </div>
  );
}
