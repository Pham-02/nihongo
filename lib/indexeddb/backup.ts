import { z } from "zod";
import { SCHEMA_VERSION, TABLE_NAMES, type AppDB, type TableName } from "./db";

const APP_ID = "nihongo-local";
const LAST_BACKUP_KEY = "lastBackupAt";

// Dates travel through JSON as {"$date": "<iso>"} and come back as Date objects.
function serialize(value: unknown): string {
  return JSON.stringify(value, function (this: Record<string, unknown>, key, v) {
    const raw = this[key];
    return raw instanceof Date ? { $date: raw.toISOString() } : v;
  });
}

function parse(text: string): unknown {
  return JSON.parse(text, (_key, v) =>
    v && typeof v === "object" && typeof v.$date === "string"
      ? new Date(v.$date)
      : v,
  );
}

const record = z.object({}).loose();

const backupSchema = z.object({
  app: z.literal(APP_ID),
  schemaVersion: z.number().int().min(1),
  exportedAt: z.date(),
  tables: z.object(
    Object.fromEntries(TABLE_NAMES.map((t) => [t, z.array(record).default([])])),
  ),
});

export type BackupFile = z.infer<typeof backupSchema>;

export async function exportBackup(db: AppDB): Promise<string> {
  const tables: Record<string, unknown[]> = {};
  for (const name of TABLE_NAMES) tables[name] = await db[name].toArray();
  const now = new Date();
  const file = {
    app: APP_ID,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: now,
    tables,
  };
  await db.meta.put({ key: LAST_BACKUP_KEY, value: now });
  return serialize(file);
}

export type ImportMode = "replace" | "merge";

export interface ImportResult {
  mode: ImportMode;
  added: number;
  skipped: number;
}

/** Throws a readable Error if the text is not a valid backup. */
export function validateBackup(text: string): BackupFile {
  let data: unknown;
  try {
    data = parse(text);
  } catch {
    throw new Error("This file is not valid JSON.");
  }
  const result = backupSchema.safeParse(data);
  if (!result.success) {
    throw new Error("This file is not a backup from this app.");
  }
  if (result.data.schemaVersion > SCHEMA_VERSION) {
    throw new Error(
      "This backup was made by a newer version of the app. Update the app first.",
    );
  }
  return result.data;
}

const KEYED: Partial<Record<TableName, string>> = {
  flashcards: "id",
  userProgress: "id",
  userSettings: "key",
  customDecks: "id",
  bookmarkedWords: "contentId",
  bookmarkedKanji: "contentId",
  bookmarkedGrammar: "contentId",
  audioMeta: "id",
};

function signature(table: TableName, row: Record<string, unknown>): string {
  const t = (v: unknown) => (v instanceof Date ? v.getTime() : String(v));
  if (table === "cardReviews") return `${row.cardId}|${t(row.reviewedAt)}`;
  return `${t(row.startedAt)}|${row.type}`; // studySessions
}

export async function importBackup(
  db: AppDB,
  text: string,
  mode: ImportMode,
): Promise<ImportResult> {
  const backup = validateBackup(text);
  let added = 0;
  let skipped = 0;

  await db.transaction("rw", TABLE_NAMES.map((n) => db[n]), async () => {
    for (const name of TABLE_NAMES) {
      const rows = backup.tables[name] as Record<string, unknown>[];
      const table = db[name] as unknown as {
        clear(): Promise<void>;
        bulkAdd(rows: unknown[]): Promise<unknown>;
        toArray(): Promise<Record<string, unknown>[]>;
      };

      if (mode === "replace") {
        await table.clear();
        if (rows.length) await table.bulkAdd(rows);
        added += rows.length;
        continue;
      }

      // merge: keep everything already on this device, add only what is new
      const existing = await table.toArray();
      const keyField = KEYED[name];
      const seen = new Set(
        existing.map((r) => (keyField ? String(r[keyField]) : signature(name, r))),
      );
      const fresh: Record<string, unknown>[] = [];
      for (const row of rows) {
        const id = keyField ? String(row[keyField]) : signature(name, row);
        if (seen.has(id)) {
          skipped++;
          continue;
        }
        seen.add(id);
        if (!keyField) delete row.id; // let auto-increment assign a new id
        fresh.push(row);
      }
      if (fresh.length) await table.bulkAdd(fresh);
      added += fresh.length;
    }
  });

  await db.meta.put({ key: LAST_BACKUP_KEY, value: new Date() });
  return { mode, added, skipped };
}

export async function getLastBackup(db: AppDB): Promise<Date | null> {
  const row = await db.meta.get(LAST_BACKUP_KEY);
  return row?.value instanceof Date ? row.value : null;
}

/** True when there is progress worth protecting and no recent backup. */
export async function isBackupDue(
  db: AppDB,
  reminderDays: number,
  now: Date = new Date(),
): Promise<boolean> {
  const hasProgress =
    (await db.flashcards.count()) > 0 || (await db.cardReviews.count()) > 0;
  if (!hasProgress) return false;
  const last = await getLastBackup(db);
  if (!last) return true;
  return now.getTime() - last.getTime() > reminderDays * 86_400_000;
}
