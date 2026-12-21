import { State } from "ts-fsrs";
import type { AppDB } from "@/lib/indexeddb/db";
import { countDueCards } from "@/lib/indexeddb/repositories/flashcards";
import { currentStreak, dailyActivity, dayKey, lastNDays, retentionRate, MATURE_STABILITY_DAYS } from "./stats";
import { startOfDay } from "./queue";
import type { ContentType, FlashcardRecord } from "@/types/progress";

export interface Summary {
  due: number;
  totalCards: number;
  reviewsToday: number;
  minutesToday: number;
  streak: number;
  /** Items with at least one graduated card, by content type. */
  learned: Record<ContentType, number>;
  /** Cards coming due per day for the next 7 days (today includes overdue). */
  upcoming: { day: string; count: number }[];
  daily: ReturnType<typeof dailyActivity>;
  retention30: number | null;
  mature: number;
  hardest: FlashcardRecord[];
  cards: FlashcardRecord[];
}

const MAX_SESSION_MS = 30 * 60_000;

export async function computeSummary(db: AppDB, now: Date = new Date()): Promise<Summary> {
  const [cards, reviews, sessions, due] = await Promise.all([
    db.flashcards.toArray(),
    db.cardReviews.toArray(),
    db.studySessions.toArray(),
    countDueCards(db, now),
  ]);

  const active = new Set<string>([...reviews.map((r) => dayKey(r.reviewedAt)), ...sessions.map((s) => dayKey(s.startedAt))]);
  const today = startOfDay(now);
  const days30 = lastNDays(30, now);
  const daily = dailyActivity(reviews, days30);
  const todayRow = daily[daily.length - 1];
  const otherMinutesToday = sessions
    .filter((s) => s.type !== "review" && s.endedAt && s.startedAt >= today)
    .reduce((sum, s) => sum + Math.min(s.endedAt!.getTime() - s.startedAt.getTime(), MAX_SESSION_MS) / 60_000, 0);

  const learnedIds: Record<ContentType, Set<string>> = { kana: new Set(), vocab: new Set(), kanji: new Set(), grammar: new Set() };
  for (const c of cards) if (c.state === State.Review) learnedIds[c.contentType].add(c.contentId);

  const days7 = lastNDays(7, now);
  const upcoming = days7.map((day) => ({ day, count: 0 }));
  for (const c of cards) {
    if (c.state === State.New) continue;
    const k = dayKey(c.due);
    const row = c.due <= now ? upcoming[0] : upcoming.find((u) => u.day === k);
    if (row) row.count++;
  }

  return {
    due,
    totalCards: cards.length,
    reviewsToday: todayRow.reviews,
    minutesToday: Math.round((todayRow.minutes + otherMinutesToday) * 10) / 10,
    streak: currentStreak(active, now),
    learned: { kana: learnedIds.kana.size, vocab: learnedIds.vocab.size, kanji: learnedIds.kanji.size, grammar: learnedIds.grammar.size },
    upcoming,
    daily,
    retention30: retentionRate(reviews.filter((r) => dayKey(r.reviewedAt) >= days30[0])),
    mature: cards.filter((c) => c.state === State.Review && c.stability >= MATURE_STABILITY_DAYS).length,
    hardest: cards.filter((c) => c.reps > 0).sort((a, b) => b.difficulty - a.difficulty).slice(0, 10),
    cards,
  };
}
