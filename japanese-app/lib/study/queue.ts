import { State } from "ts-fsrs";
import type { AppDB } from "@/lib/indexeddb/db";
import type { FlashcardRecord } from "@/types/progress";
import { getSettings } from "@/lib/indexeddb/repositories/settings";

export interface QueueOptions {
  deckId?: string | "all";
  /** Include cards that come due within the next 24 hours. */
  studyAhead?: boolean;
  /** Extra new cards beyond the daily limit. */
  extraNew?: number;
  now?: Date;
}

export const startOfDay = (d: Date) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

/** How many new cards were introduced today (their first review happened today). */
export async function newIntroducedToday(db: AppDB, now: Date): Promise<number> {
  return db.cardReviews
    .where("reviewedAt")
    .aboveOrEqual(startOfDay(now))
    .filter((r) => r.stateBefore === State.New)
    .count();
}

/** Due cards first (most overdue first), then new cards up to the daily limit. */
export async function buildQueue(db: AppDB, opts: QueueOptions = {}): Promise<FlashcardRecord[]> {
  const now = opts.now ?? new Date();
  const settings = await getSettings(db);
  const inDeck = (c: FlashcardRecord) =>
    !opts.deckId || opts.deckId === "all" || c.deckId === opts.deckId;
  const horizon = opts.studyAhead ? new Date(now.getTime() + 86_400_000) : now;

  const due = (
    await db.flashcards
      .where("due")
      .belowOrEqual(horizon)
      .filter((c) => c.state !== State.New && inDeck(c))
      .toArray()
  )
    .sort((a, b) => a.due.getTime() - b.due.getTime())
    .slice(0, settings.dailyReviewLimit);

  const quota = Math.max(0, settings.dailyNewCards - (await newIntroducedToday(db, now))) + (opts.extraNew ?? 0);
  const fresh = quota
    ? (
        await db.flashcards
          .where("state")
          .equals(State.New)
          .filter(inDeck)
          .toArray()
      )
        .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
        .slice(0, quota)
    : [];

  return [...due, ...fresh];
}
