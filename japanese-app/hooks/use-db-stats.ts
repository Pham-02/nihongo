"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { getDb } from "@/lib/indexeddb/db";
import { countDueCards } from "@/lib/indexeddb/repositories/flashcards";
import { getLastBackup, isBackupDue } from "@/lib/indexeddb/backup";
import { DEFAULT_SETTINGS } from "@/lib/indexeddb/repositories/settings";

export function useDbStats() {
  return useLiveQuery(async () => {
    const db = getDb();
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const [due, totalCards, reviewsToday, backupDue, lastBackup] = await Promise.all([
      countDueCards(db),
      db.flashcards.count(),
      db.cardReviews.where("reviewedAt").aboveOrEqual(startOfDay).count(),
      isBackupDue(db, DEFAULT_SETTINGS.backupReminderDays),
      getLastBackup(db),
    ]);
    return { due, totalCards, reviewsToday, backupDue, lastBackup };
  }, []);
}
