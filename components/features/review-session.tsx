"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Rating, type Grade } from "ts-fsrs";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LoadError, Loading } from "./list-states";
import { CardView, buildFace } from "./review-card";
import { useData } from "@/hooks/use-data";
import { useSettings } from "@/hooks/use-settings";
import { createScheduler } from "@/lib/fsrs/scheduler";
import { getDb } from "@/lib/indexeddb/db";
import { applyReview } from "@/lib/indexeddb/repositories/flashcards";
import { loadIndex } from "@/lib/japanese-data/loaders";
import { buildQueue, type QueueOptions } from "@/lib/study/queue";
import { startSession, touchSession } from "@/lib/study/sessions";
import { formatInterval } from "@/lib/study/stats";
import type { FlashcardRecord } from "@/types/progress";
import { cn } from "@/lib/utils";

const RATINGS: { grade: Grade; label: string; key: string }[] = [
  { grade: Rating.Again, label: "Again", key: "1" },
  { grade: Rating.Hard, label: "Hard", key: "2" },
  { grade: Rating.Good, label: "Good", key: "3" },
  { grade: Rating.Easy, label: "Easy", key: "4" },
];

export function ReviewSession({ options, onExit }: { options: QueueOptions; onExit: () => void }) {
  const settings = useSettings();
  const index = useData(loadIndex);
  const [queue, setQueue] = useState<FlashcardRecord[] | null>(null);
  const [pos, setPos] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [done, setDone] = useState(0);
  const shownAt = useRef(Date.now());
  const sessionId = useRef<number | null>(null);
  const scheduler = useRef(createScheduler({ requestRetention: settings.requestRetention }));

  useEffect(() => {
    scheduler.current = createScheduler({ requestRetention: settings.requestRetention });
  }, [settings.requestRetention]);

  useEffect(() => {
    let live = true;
    buildQueue(getDb(), options).then((q) => live && setQueue(q));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const card = queue?.[pos];
  const face = card && index.data ? buildFace(card, index.data) : null;

  useEffect(() => {
    setRevealed(false);
    shownAt.current = Date.now();
  }, [pos]);

  const answer = useCallback(
    async (grade: Grade) => {
      if (!card) return;
      const db = getDb();
      if (sessionId.current === null) sessionId.current = await startSession(db, "review");
      await applyReview(db, scheduler.current, card.id, grade, { durationMs: Date.now() - shownAt.current });
      await touchSession(db, sessionId.current, done + 1);
      setDone((d) => d + 1);
      setPos((p) => p + 1);
    },
    [card, done],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (!revealed && (e.key === " " || e.key === "Enter")) { e.preventDefault(); setRevealed(true); }
      else if (revealed) {
        const r = RATINGS.find((x) => x.key === e.key);
        if (r) void answer(r.grade);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [revealed, answer]);

  if (!queue || index.loading) return <Loading what="your cards" />;
  if (index.error) return <LoadError message={index.error} />;

  if (!card) {
    return (
      <Card className="space-y-3 text-center">
        <p className="text-xl font-semibold">{done ? "Session complete" : "Nothing to review right now"}</p>
        <p className="text-sm text-muted">{done ? `You reviewed ${done} card${done === 1 ? "" : "s"}.` : "Add items from Kana, Vocabulary, Kanji or Grammar, or come back later."}</p>
        <Button onClick={onExit}>Back</Button>
      </Card>
    );
  }

  if (!face) {
    // content removed by a dataset update: skip it rather than blocking the queue
    return (
      <Card className="space-y-3">
        <p>This card&apos;s content is no longer in the dataset ({card.contentId}).</p>
        <Button onClick={() => setPos((p) => p + 1)}>Skip</Button>
      </Card>
    );
  }

  const preview = revealed ? scheduler.current.repeat(card, new Date()) : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm text-muted">
        <span>Card {pos + 1} of {queue.length}</span>
        <button className="underline" onClick={onExit}>End session</button>
      </div>
      <CardView face={face} revealed={revealed} />
      {!revealed ? (
        <Button className="w-full" onClick={() => setRevealed(true)}>Show answer (space)</Button>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {RATINGS.map((r) => (
            <button key={r.label} onClick={() => answer(r.grade)}
              className={cn("min-h-14 rounded-md border border-line bg-surface text-sm hover:bg-paper", r.grade === Rating.Again && "text-warn")}>
              <div className="font-medium">{r.label}</div>
              <div className="text-xs text-muted">{formatInterval(preview![r.grade].card.scheduled_days || (preview![r.grade].card.due.getTime() - Date.now()) / 86_400_000)}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
