import { beforeEach, describe, expect, it } from "vitest";
import { AppDB } from "@/lib/indexeddb/db";
import { newFlashcard } from "@/lib/fsrs/card-factory";
import { createScheduler, Rating } from "@/lib/fsrs/scheduler";
import { addCards, applyReview } from "@/lib/indexeddb/repositories/flashcards";
import { exportBackup, getLastBackup, importBackup, isBackupDue, validateBackup } from "@/lib/indexeddb/backup";

const scheduler = createScheduler({ enableFuzz: false });
const t0 = new Date("2026-01-01T09:00:00Z");
let n = 0;
const fresh = () => new AppDB(`test-backup-${n++}`);

async function seeded() {
  const db = fresh();
  const card = newFlashcard("kana", "kana:あ", "kana-recognition", { now: t0 });
  await addCards(db, [card]);
  await applyReview(db, scheduler, card.id, Rating.Good, { now: t0 });
  await db.bookmarkedWords.add({ contentId: "vocab:n5:1", createdAt: t0 });
  return { db, card };
}

describe("backup and restore", () => {
  it("round-trips data, including Date fields", async () => {
    const { db, card } = await seeded();
    const text = await exportBackup(db);

    const target = fresh();
    const r = await importBackup(target, text, "replace");
    expect(r.added).toBeGreaterThanOrEqual(3);

    const restored = await target.flashcards.get(card.id);
    const original = await db.flashcards.get(card.id);
    expect(restored?.due).toBeInstanceOf(Date);
    expect(restored?.due.getTime()).toBe(original?.due.getTime());
    expect(await target.cardReviews.count()).toBe(1);
    expect(await target.bookmarkedWords.count()).toBe(1);
  });

  it("merge skips duplicates and keeps existing progress", async () => {
    const { db } = await seeded();
    const text = await exportBackup(db);

    const r = await importBackup(db, text, "merge");
    expect(r.added).toBe(0);
    expect(r.skipped).toBeGreaterThanOrEqual(3);
    expect(await db.flashcards.count()).toBe(1);
    expect(await db.cardReviews.count()).toBe(1);
  });

  it("merge adds only new records from another device", async () => {
    const { db } = await seeded();
    const other = fresh();
    await addCards(other, [newFlashcard("kana", "kana:い", "kana-recognition", { now: t0 })]);
    await importBackup(db, await exportBackup(other), "merge");
    expect(await db.flashcards.count()).toBe(2);
  });

  it("rejects files that are not backups", () => {
    expect(() => validateBackup("not json")).toThrow(/not valid JSON/);
    expect(() => validateBackup(JSON.stringify({ hello: "world" }))).toThrow(/not a backup/);
  });

  it("rejects backups from a newer schema", () => {
    const bad = JSON.stringify({ app: "nihongo-local", schemaVersion: 99, exportedAt: { $date: t0.toISOString() }, tables: {} });
    expect(() => validateBackup(bad)).toThrow(/newer version/);
  });

  it("flags a backup as due only when there is progress to protect", async () => {
    const empty = fresh();
    expect(await isBackupDue(empty, 7)).toBe(false);

    const { db } = await seeded();
    expect(await isBackupDue(db, 7)).toBe(true);
    await exportBackup(db);
    expect(await getLastBackup(db)).toBeInstanceOf(Date);
    expect(await isBackupDue(db, 7)).toBe(false);
    expect(await isBackupDue(db, 7, new Date(Date.now() + 8 * 86_400_000))).toBe(true);
  });
});
