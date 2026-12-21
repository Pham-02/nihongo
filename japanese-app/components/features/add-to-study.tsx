"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getDb } from "@/lib/indexeddb/db";
import { addToStudy } from "@/lib/study/cards";
import type { ContentType } from "@/types/progress";

export function AddToStudy({
  type, ids, label = "Add to study",
}: { type: ContentType; ids: string[]; label?: string }) {
  const decks = useLiveQuery(() => getDb().customDecks.toArray(), []);
  const [deck, setDeck] = useState("");
  const [msg, setMsg] = useState("");

  async function add() {
    const r = await addToStudy(getDb(), type, ids, deck || null);
    setMsg(r.added ? `Added ${r.added} card${r.added === 1 ? "" : "s"}.` : "Already in your study list.");
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button variant="outline" onClick={add}>
        <Plus size={16} /> {label}
      </Button>
      {!!decks?.length && (
        <select
          aria-label="Deck"
          value={deck}
          onChange={(e) => setDeck(e.target.value)}
          className="min-h-10 rounded-md border border-line bg-surface px-2 text-sm"
        >
          <option value="">No deck</option>
          {decks.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      )}
      {msg && <span role="status" className="text-sm text-muted">{msg}</span>}
    </span>
  );
}
