"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { State } from "ts-fsrs";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getDb } from "@/lib/indexeddb/db";

export function DeckManager() {
  const [name, setName] = useState("");
  const rows = useLiveQuery(async () => {
    const db = getDb();
    const decks = await db.customDecks.toArray();
    return Promise.all(decks.map(async (d) => ({ ...d, cards: await db.flashcards.where("deckId").equals(d.id).count() })));
  }, []);

  async function create() {
    const n = name.trim();
    if (!n) return;
    await getDb().customDecks.add({ id: crypto.randomUUID(), name: n, description: "", createdAt: new Date() });
    setName("");
  }

  async function remove(id: string, label: string) {
    if (!confirm(`Delete deck "${label}"? Its cards stay in your study list without a deck.`)) return;
    const db = getDb();
    await db.transaction("rw", db.customDecks, db.flashcards, async () => {
      await db.flashcards.where("deckId").equals(id).modify({ deckId: null });
      await db.customDecks.delete(id);
    });
  }

  return (
    <Card className="space-y-3">
      <h2 className="font-semibold">Custom decks</h2>
      <p className="text-sm text-muted">Pick a deck when you tap &ldquo;Add to study&rdquo;, then study just that deck.</p>
      <div className="flex gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && create()}
          placeholder="New deck name" aria-label="New deck name" className="min-h-10 flex-1 rounded-md border border-line bg-surface px-3" />
        <Button onClick={create}>Create</Button>
      </div>
      <ul className="divide-y divide-line">
        {rows?.map((d) => (
          <li key={d.id} className="flex items-center justify-between py-2">
            <span>{d.name} <span className="text-sm text-muted">({d.cards} cards)</span></span>
            <Button variant="ghost" aria-label={`Delete deck ${d.name}`} className="px-3" onClick={() => remove(d.id, d.name)}><Trash2 size={16} /></Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

// re-export for tests that need the New state constant without importing ts-fsrs twice
export const NEW_STATE = State.New;
