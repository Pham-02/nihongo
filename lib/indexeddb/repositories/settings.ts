import type { AppDB } from "../db";
import type { CardTemplate } from "@/types/progress";

export interface AppSettings {
  dailyNewCards: number;
  dailyReviewLimit: number;
  /** Goal shown on the dashboard: reviews per day. */
  dailyGoal: number;
  requestRetention: number;
  backupReminderDays: number;
  /** Extra vocabulary card templates created when adding words to study. */
  vocabTemplates: CardTemplate[];
  ttsRate: number;
  /** Optional local VOICEVOX engine, e.g. http://127.0.0.1:50021 (empty = off). */
  voicevoxUrl: string;
  voicevoxSpeaker: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  dailyNewCards: 20,
  dailyReviewLimit: 200,
  dailyGoal: 30,
  requestRetention: 0.9,
  backupReminderDays: 7,
  vocabTemplates: ["jp-to-en"],
  ttsRate: 1,
  voicevoxUrl: "",
  voicevoxSpeaker: 1,
};

export async function getSettings(db: AppDB): Promise<AppSettings> {
  const rows = await db.userSettings.toArray();
  const merged: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    if (row.key in DEFAULT_SETTINGS) merged[row.key] = row.value;
  }
  return merged as unknown as AppSettings;
}

export async function setSetting<K extends keyof AppSettings>(
  db: AppDB,
  key: K,
  value: AppSettings[K],
): Promise<void> {
  await db.userSettings.put({ key, value });
}
