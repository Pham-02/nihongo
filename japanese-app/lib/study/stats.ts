import type { CardReviewRecord } from "@/types/progress";

export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Consecutive days with activity, ending today (or yesterday if nothing yet today). */
export function currentStreak(activeDays: Set<string>, now: Date = new Date()): number {
  const d = new Date(now);
  d.setHours(12, 0, 0, 0);
  if (!activeDays.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (activeDays.has(dayKey(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function lastNDays(n: number, now: Date = new Date()): string[] {
  const out: string[] = [];
  const d = new Date(now);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - (n - 1));
  for (let i = 0; i < n; i++) {
    out.push(dayKey(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
}

const MAX_REVIEW_MS = 60_000; // ignore idle time when summing study time

export function dailyActivity(reviews: CardReviewRecord[], days: string[]) {
  const map = new Map(days.map((k) => [k, { day: k, reviews: 0, minutes: 0, correct: 0 }]));
  for (const r of reviews) {
    const row = map.get(dayKey(r.reviewedAt));
    if (!row) continue;
    row.reviews++;
    row.minutes += Math.min(r.durationMs, MAX_REVIEW_MS) / 60_000;
    if (r.rating > 1) row.correct++;
  }
  return [...map.values()].map((r) => ({
    ...r,
    minutes: Math.round(r.minutes * 10) / 10,
    retention: r.reviews ? Math.round((r.correct / r.reviews) * 100) : null,
  }));
}

export function retentionRate(reviews: CardReviewRecord[]): number | null {
  if (!reviews.length) return null;
  return Math.round((reviews.filter((r) => r.rating > 1).length / reviews.length) * 100);
}

export const MATURE_STABILITY_DAYS = 21;

export function formatInterval(days: number): string {
  if (days < 1 / 1440) return "<1m";
  if (days < 1) {
    const mins = Math.round(days * 1440);
    return mins < 60 ? `${mins}m` : `${Math.round(mins / 60)}h`;
  }
  if (days < 30) return `${Math.round(days)}d`;
  if (days < 365) return `${Math.round(days / 30)}mo`;
  return `${(days / 365).toFixed(1)}y`;
}
