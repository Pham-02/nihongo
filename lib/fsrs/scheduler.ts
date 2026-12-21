import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  Rating,
  State,
  type Card,
  type FSRS,
  type Grade,
} from "ts-fsrs";

export { Rating, State };
export type { Grade };

export interface SchedulerOptions {
  /** Target recall probability at review time (0.7 - 0.99). Default 0.9. */
  requestRetention?: number;
  /** Fuzz spreads due dates slightly. Turn off for deterministic tests. */
  enableFuzz?: boolean;
  maximumInterval?: number;
}

export function createScheduler(options: SchedulerOptions = {}): FSRS {
  return fsrs(
    generatorParameters({
      request_retention: options.requestRetention ?? 0.9,
      enable_fuzz: options.enableFuzz ?? true,
      maximum_interval: options.maximumInterval ?? 36500,
    }),
  );
}

export interface ReviewOutcome {
  card: Card;
  stateBefore: State;
  stateAfter: State;
  scheduledDays: number;
}

/** Apply one rating to a card and return the next scheduling state. */
export function reviewCard(
  scheduler: FSRS,
  card: Card,
  rating: Grade,
  now: Date = new Date(),
): ReviewOutcome {
  const { card: next, log } = scheduler.next(card, now, rating);
  return {
    card: next,
    stateBefore: log.state,
    stateAfter: next.state,
    scheduledDays: next.scheduled_days,
  };
}

export { createEmptyCard };
