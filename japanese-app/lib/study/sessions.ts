import type { AppDB } from "@/lib/indexeddb/db";
import type { StudySessionRecord } from "@/types/progress";

export async function startSession(db: AppDB, type: StudySessionRecord["type"]): Promise<number> {
  return (await db.studySessions.add({ startedAt: new Date(), endedAt: null, type, itemsStudied: 0 })) as number;
}

export async function touchSession(db: AppDB, id: number, itemsStudied: number) {
  await db.studySessions.update(id, { endedAt: new Date(), itemsStudied });
}

/** Log a finished activity (quiz, reading set, ...) in one call. */
export async function logActivity(db: AppDB, type: StudySessionRecord["type"], startedAt: Date, items: number) {
  await db.studySessions.add({ startedAt, endedAt: new Date(), type, itemsStudied: items });
}
