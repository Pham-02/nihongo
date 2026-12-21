import type { Card } from "ts-fsrs";
import { State } from "ts-fsrs";
import type { FSRS, Grade } from "ts-fsrs";
import { reviewCard } from "@/lib/fsrs/scheduler";
import type { AppDB } from "../db";
import type { FlashcardRecord } from "@/types/progress";

/** Add cards, skipping ones that already exist (duplicate detection by id). */
export async function addCards(
  db: AppDB,
  cards: FlashcardRecord[],
): Promise<{ added: number; skipped: number }> {
  const existing = new Set(
    (await db.flashcards.bulkGet(cards.map((c) => c.id)))
      .filter(Boolean)
      .map((c) => c!.id),
  );
  const fresh = cards.filter((c) => !existing.has(c.id));
  if (fresh.length) await db.flashcards.bulkAdd(fresh);
  return { added: fresh.length, skipped: cards.length - fresh.length };
}

/** Cards ready to study now: anything not New whose due time has passed. */
export function dueCardsQuery(db: AppDB, now: Date) {
  return db.flashcards
    .where("due")
    .belowOrEqual(now)
    .filter((c) => c.state !== State.New);
}

export async function getDueCards(
  db: AppDB,
  now: Date = new Date(),
  limit = 200,
): Promise<FlashcardRecord[]> {
  return dueCardsQuery(db, now).limit(limit).toArray();
}

export async function countDueCards(
  db: AppDB,
  now: Date = new Date(),
): Promise<number> {
  return dueCardsQuery(db, now).count();
}

export async function countNewCards(db: AppDB): Promise<number> {
  return db.flashcards.where("state").equals(State.New).count();
}

/**
 * Apply a rating to a card and log the review in a single transaction, so a
 * crash can never leave a card rescheduled without its history entry.
 */
export async function applyReview(
  db: AppDB,
  scheduler: FSRS,
  cardId: string,
  rating: Grade,
  opts: { now?: Date; durationMs?: number } = {},
): Promise<FlashcardRecord> {
  const now = opts.now ?? new Date();
  return db.transaction("rw", db.flashcards, db.cardReviews, async () => {
    const record = await db.flashcards.get(cardId);
    if (!record) throw new Error(`Card not found: ${cardId}`);

    const { id, contentType, contentId, template, deckId, createdAt, ...fsrsCard } =
      record;
    const outcome = reviewCard(scheduler, fsrsCard as Card, rating, now);
    const updated: FlashcardRecord = {
      ...outcome.card,
      id,
      contentType,
      contentId,
      template,
      deckId,
      createdAt,
    };

    await db.flashcards.put(updated);
    await db.cardReviews.add({
      cardId,
      reviewedAt: now,
      rating,
      stateBefore: outcome.stateBefore,
      stateAfter: outcome.stateAfter,
      scheduledDays: outcome.scheduledDays,
      durationMs: opts.durationMs ?? 0,
    });
    return updated;
  });
}

export async function countReviewsSince(db: AppDB, since: Date): Promise<number> {
  return db.cardReviews.where("reviewedAt").aboveOrEqual(since).count();
}
