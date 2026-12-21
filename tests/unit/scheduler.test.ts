import { describe, expect, it } from "vitest";
import { createEmptyCard, createScheduler, Rating, reviewCard, State } from "@/lib/fsrs/scheduler";

const scheduler = createScheduler({ enableFuzz: false });
const t0 = new Date("2026-01-01T09:00:00Z");

describe("fsrs scheduler", () => {
  it("moves a new card into learning and schedules it in the future", () => {
    const out = reviewCard(scheduler, createEmptyCard(t0), Rating.Good, t0);
    expect(out.stateBefore).toBe(State.New);
    expect(out.stateAfter).toBe(State.Learning);
    expect(out.card.due.getTime()).toBeGreaterThan(t0.getTime());
    expect(out.card.reps).toBe(1);
  });

  it("graduates a card to review after repeated Good ratings", () => {
    let card = createEmptyCard(t0);
    let now = t0;
    for (let i = 0; i < 4; i++) {
      card = reviewCard(scheduler, card, Rating.Good, now).card;
      now = card.due;
    }
    expect(card.state).toBe(State.Review);
    expect(card.scheduled_days).toBeGreaterThanOrEqual(1);
  });

  it("Easy gives a longer interval than Hard", () => {
    const base = createEmptyCard(t0);
    const hard = reviewCard(scheduler, base, Rating.Hard, t0).card.due.getTime();
    const easy = reviewCard(scheduler, base, Rating.Easy, t0).card.due.getTime();
    expect(easy).toBeGreaterThan(hard);
  });

  it("failing a review card counts a lapse and relearns it", () => {
    let card = createEmptyCard(t0);
    let now = t0;
    for (let i = 0; i < 4; i++) {
      card = reviewCard(scheduler, card, Rating.Good, now).card;
      now = card.due;
    }
    const failed = reviewCard(scheduler, card, Rating.Again, now).card;
    expect(failed.lapses).toBe(1);
    expect(failed.state).toBe(State.Relearning);
  });
});
