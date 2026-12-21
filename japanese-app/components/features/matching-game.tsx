"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { shuffle } from "@/lib/study/quizzes";
import { cn } from "@/lib/utils";

export interface MatchPair {
  left: string;
  right: string;
}

/** Match each item on the left with its partner on the right. */
export function MatchingGame({ pool, pairs = 6, leftLang = "ja" }: { pool: MatchPair[]; pairs?: number; leftLang?: string }) {
  const [round, setRound] = useState(0);
  const game = useMemo(() => {
    const chosen = shuffle(pool).slice(0, pairs);
    return { chosen, left: shuffle(chosen.map((p) => p.left)), right: shuffle(chosen.map((p) => p.right)) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round, pool]);
  const [left, setLeft] = useState<string | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [wrong, setWrong] = useState(0);
  const partner = new Map(game.chosen.map((p) => [p.left, p.right]));

  function pickRight(r: string) {
    if (!left) return;
    if (partner.get(left) === r) setMatched(new Set(matched).add(left));
    else setWrong((w) => w + 1);
    setLeft(null);
  }
  const finished = matched.size === game.chosen.length;
  const reset = () => { setRound((r) => r + 1); setMatched(new Set()); setLeft(null); setWrong(0); };

  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Matching game</h2>
        <span className="text-sm text-muted">Mistakes: {wrong}</span>
      </div>
      {finished ? (
        <p role="status">All matched with {wrong} mistake{wrong === 1 ? "" : "s"}.</p>
      ) : (
        <p className="text-sm text-muted">Tap an item on the left, then its match on the right.</p>
      )}
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          {game.left.map((l) => (
            <button key={l} lang={leftLang} disabled={matched.has(l)} onClick={() => setLeft(l)}
              className={cn("min-h-12 rounded-md border px-2 text-xl", matched.has(l) ? "opacity-30" : "bg-surface", left === l ? "border-accent bg-accent/15" : "border-line")}>
              {l}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2">
          {game.right.map((r) => {
            const done = [...matched].some((m) => partner.get(m) === r);
            return (
              <button key={r} disabled={done || !left} onClick={() => pickRight(r)}
                className={cn("min-h-12 rounded-md border border-line px-2", done ? "opacity-30" : "bg-surface")}>
                {r}
              </button>
            );
          })}
        </div>
      </div>
      <Button variant="outline" onClick={reset}>New game</Button>
    </Card>
  );
}
