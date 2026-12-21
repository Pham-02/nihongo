import { describe, expect, it } from "vitest";
import { AppDB } from "@/lib/indexeddb/db";
import { newFlashcard } from "@/lib/fsrs/card-factory";
import { createScheduler, Rating } from "@/lib/fsrs/scheduler";
import { addCards, applyReview } from "@/lib/indexeddb/repositories/flashcards";
import { setSetting } from "@/lib/indexeddb/repositories/settings";
import { addToStudy, templatesFor } from "@/lib/study/cards";
import { buildQueue } from "@/lib/study/queue";
import { computeSummary } from "@/lib/study/summary";
import { currentStreak, dayKey, dailyActivity, formatInterval, lastNDays, retentionRate } from "@/lib/study/stats";

const scheduler = createScheduler({ enableFuzz: false });
let n = 0;
const fresh = () => new AppDB(`test-study-${n++}`);
const t0 = new Date("2026-03-10T09:00:00");

describe("adding to study", () => {
  it("creates one card per template and skips duplicates", async () => {
    const db = fresh();
    expect(await addToStudy(db, "kanji", ["kanji:日"])).toEqual({ added: 2, skipped: 0 });
    expect(await addToStudy(db, "kanji", ["kanji:日"])).toEqual({ added: 0, skipped: 2 });
  });
  it("honours the vocabulary template setting", async () => {
    const db = fresh();
    await setSetting(db, "vocabTemplates", ["jp-to-en", "audio-to-word"]);
    expect((await addToStudy(db, "vocab", ["vocab:a"])).added).toBe(2);
    expect(templatesFor("vocab", [])).toEqual(["jp-to-en"]);
  });
  it("puts cards in a deck", async () => {
    const db = fresh();
    await addToStudy(db, "kana", ["kana:あ"], "deck1");
    expect((await db.flashcards.toArray())[0].deckId).toBe("deck1");
  });
});

describe("review queue", () => {
  it("limits new cards per day and counts today's introductions", async () => {
    const db = fresh();
    await setSetting(db, "dailyNewCards", 2);
    await addCards(db, ["a", "b", "c", "d"].map((c) => newFlashcard("kana", `kana:${c}`, "kana-recognition", { now: t0 })));
    let q = await buildQueue(db, { now: t0 });
    expect(q).toHaveLength(2);
    await applyReview(db, scheduler, q[0].id, Rating.Good, { now: t0 });
    q = await buildQueue(db, { now: t0 });
    expect(q.filter((c) => c.reps === 0)).toHaveLength(1); // quota of 2 minus 1 introduced
    expect((await buildQueue(db, { now: t0, extraNew: 5 })).filter((c) => c.reps === 0).length).toBeGreaterThan(1);
  });

  it("lists due cards first, only from the chosen deck, and supports study-ahead", async () => {
    const db = fresh();
    const a = newFlashcard("kana", "kana:a", "kana-recognition", { now: t0, deckId: "d1" });
    const b = newFlashcard("kana", "kana:b", "kana-recognition", { now: t0 });
    await addCards(db, [a, b]);
    await applyReview(db, scheduler, a.id, Rating.Good, { now: t0 });
    await applyReview(db, scheduler, b.id, Rating.Good, { now: t0 });
    const later = new Date(t0.getTime() + 3600_000);
    expect(await buildQueue(db, { now: later, deckId: "d1" })).toHaveLength(1);
    expect(await buildQueue(db, { now: new Date(t0.getTime() + 60_000) })).toHaveLength(0);
    expect((await buildQueue(db, { now: new Date(t0.getTime() + 60_000), studyAhead: true })).length).toBe(2);
  });
});

describe("statistics helpers", () => {
  it("computes streaks", () => {
    const now = new Date("2026-03-10T15:00:00");
    const days = (...d: number[]) => new Set(d.map((x) => dayKey(new Date(2026, 2, x, 12))));
    expect(currentStreak(days(10, 9, 8), now)).toBe(3);
    expect(currentStreak(days(9, 8), now)).toBe(2); // not studied yet today
    expect(currentStreak(days(7, 6), now)).toBe(0);
    expect(currentStreak(days(10, 8), now)).toBe(1);
  });
  it("aggregates daily activity and retention", () => {
    const now = new Date("2026-03-10T15:00:00");
    const r = (rating: number, ms: number) => ({ cardId: "x", reviewedAt: now, rating, stateBefore: 2, stateAfter: 2, scheduledDays: 1, durationMs: ms });
    const reviews = [r(3, 6000), r(1, 6000), r(4, 600000)];
    const row = dailyActivity(reviews, lastNDays(3, now)).at(-1)!;
    expect(row).toMatchObject({ reviews: 3, retention: 67 });
    expect(row.minutes).toBe(1.2); // idle time capped at 60 s per review
    expect(retentionRate(reviews)).toBe(67);
    expect(retentionRate([])).toBeNull();
  });
  it("formats intervals", () => {
    expect([formatInterval(0.003), formatInterval(0.02), formatInterval(3), formatInterval(45), formatInterval(800)]).toEqual(["4m", "29m", "3d", "2mo", "2.2y"]);
  });
});

describe("dashboard summary", () => {
  it("summarizes progress from the database", async () => {
    const db = fresh();
    const now = new Date();
    await addToStudy(db, "kana", ["kana:あ", "kana:い"]);
    const cards = await db.flashcards.toArray();
    for (const c of cards) await applyReview(db, scheduler, c.id, Rating.Easy, { now: new Date(now.getTime() - 1000), durationMs: 3000 });
    const s = await computeSummary(db, now);
    expect(s.totalCards).toBe(2);
    expect(s.reviewsToday).toBe(2);
    expect(s.streak).toBe(1);
    expect(s.upcoming).toHaveLength(7);
    expect(s.hardest.length).toBe(2);
  });
});
