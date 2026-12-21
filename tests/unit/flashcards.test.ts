import { beforeEach, describe, expect, it } from "vitest";
import { AppDB } from "@/lib/indexeddb/db";
import { newFlashcard } from "@/lib/fsrs/card-factory";
import { createScheduler, Rating, State } from "@/lib/fsrs/scheduler";
import {
  addCards,
  applyReview,
  countDueCards,
  countNewCards,
  getDueCards,
} from "@/lib/indexeddb/repositories/flashcards";

const scheduler = createScheduler({ enableFuzz: false });
const t0 = new Date("2026-01-01T09:00:00Z");
let db: AppDB;
let n = 0;

beforeEach(() => {
  db = new AppDB(`test-cards-${n++}`);
});

describe("flashcard repository", () => {
  it("detects duplicates by card id", async () => {
    const card = newFlashcard("kana", "kana:あ", "kana-recognition", { now: t0 });
    expect(await addCards(db, [card])).toEqual({ added: 1, skipped: 0 });
    expect(await addCards(db, [card])).toEqual({ added: 0, skipped: 1 });
    expect(await db.flashcards.count()).toBe(1);
  });

  it("does not list new cards as due", async () => {
    await addCards(db, [newFlashcard("kana", "kana:あ", "kana-recognition", { now: t0 })]);
    expect(await countDueCards(db, new Date(t0.getTime() + 1000))).toBe(0);
    expect(await countNewCards(db)).toBe(1);
  });

  it("reschedules a card and logs the review atomically", async () => {
    const card = newFlashcard("kanji", "kanji:日", "kanji-meaning", { now: t0 });
    await addCards(db, [card]);

    const updated = await applyReview(db, scheduler, card.id, Rating.Good, { now: t0, durationMs: 1500 });
    expect(updated.state).toBe(State.Learning);
    expect(updated.contentId).toBe("kanji:日");

    const stored = await db.flashcards.get(card.id);
    expect(stored?.due.getTime()).toBe(updated.due.getTime());

    const log = await db.cardReviews.toArray();
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ cardId: card.id, rating: Rating.Good, stateBefore: State.New, durationMs: 1500 });
  });

  it("returns a reviewed card once it is due", async () => {
    const card = newFlashcard("vocab", "vocab:n5:1", "jp-to-en", { now: t0 });
    await addCards(db, [card]);
    const updated = await applyReview(db, scheduler, card.id, Rating.Good, { now: t0 });

    expect(await getDueCards(db, t0)).toHaveLength(0);
    const later = new Date(updated.due.getTime() + 1000);
    expect(await getDueCards(db, later)).toHaveLength(1);
  });

  it("throws for an unknown card", async () => {
    await expect(applyReview(db, scheduler, "nope", Rating.Good)).rejects.toThrow(/not found/i);
  });

  it("keeps progress when the database is closed and reopened (refresh)", async () => {
    const name = `test-persist-${n++}`;
    const first = new AppDB(name);
    const card = newFlashcard("kana", "kana:い", "kana-recognition", { now: t0 });
    await addCards(first, [card]);
    await applyReview(first, scheduler, card.id, Rating.Good, { now: t0 });
    first.close();

    const second = new AppDB(name);
    expect(await second.flashcards.count()).toBe(1);
    expect(await second.cardReviews.count()).toBe(1);
    expect((await second.flashcards.get(card.id))?.reps).toBe(1);
  });
});
