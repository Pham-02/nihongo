"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { State } from "ts-fsrs";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DeckManager } from "@/components/features/deck-manager";
import { ReviewSession } from "@/components/features/review-session";
import { getDb } from "@/lib/indexeddb/db";
import { buildQueue, type QueueOptions } from "@/lib/study/queue";

export default function ReviewPage() {
  const [session, setSession] = useState<{ key: number; options: QueueOptions } | null>(null);
  const [deckId, setDeckId] = useState("all");
  const [studyAhead, setStudyAhead] = useState(false);
  const [extraNew, setExtraNew] = useState(0);

  const decks = useLiveQuery(() => getDb().customDecks.toArray(), []);
  const info = useLiveQuery(async () => {
    const db = getDb();
    const options: QueueOptions = { deckId, studyAhead, extraNew };
    const q = await buildQueue(db, options);
    const newCount = q.filter((c) => c.state === State.New).length;
    const total = await db.flashcards.count();
    return { dueCount: q.length - newCount, newCount, total };
  }, [deckId, studyAhead, extraNew]);

  if (session) {
    return (
      <div className="space-y-5">
        <h1 className="text-2xl font-semibold">Review</h1>
        <ReviewSession key={session.key} options={session.options} onExit={() => setSession(null)} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Review</h1>
      <Card className="space-y-4">
        <div className="grid grid-cols-3 gap-3 text-center">
          <div><div className="text-3xl font-semibold">{info?.dueCount ?? "–"}</div><div className="text-sm text-muted">Due</div></div>
          <div><div className="text-3xl font-semibold">{info?.newCount ?? "–"}</div><div className="text-sm text-muted">New</div></div>
          <div><div className="text-3xl font-semibold">{info?.total ?? "–"}</div><div className="text-sm text-muted">All cards</div></div>
        </div>
        <Button className="w-full" disabled={!info || info.dueCount + info.newCount === 0}
          onClick={() => setSession({ key: Date.now(), options: { deckId, studyAhead, extraNew } })}>
          Start review
        </Button>
        {info && info.total === 0 && <p className="text-sm text-muted">No cards yet. Use &ldquo;Add to study&rdquo; on the Kana, Vocabulary, Kanji or Grammar pages.</p>}
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold">Custom study</h2>
        <label className="flex items-center justify-between gap-3 text-sm">Deck
          <select value={deckId} onChange={(e) => setDeckId(e.target.value)} className="min-h-10 rounded-md border border-line bg-surface px-2">
            <option value="all">All cards</option>
            {decks?.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={studyAhead} onChange={(e) => setStudyAhead(e.target.checked)} />
          Study ahead (include cards due in the next 24 hours)
        </label>
        <label className="flex items-center justify-between gap-3 text-sm">Extra new cards beyond the daily limit
          <input type="number" min={0} max={200} value={extraNew} onChange={(e) => setExtraNew(Math.max(0, Number(e.target.value) || 0))}
            className="min-h-10 w-24 rounded-md border border-line bg-surface px-2" />
        </label>
      </Card>

      <DeckManager />
    </div>
  );
}
