import { describe, expect, it } from "vitest";
import { AppDB } from "@/lib/indexeddb/db";
import { DEFAULT_SETTINGS, getSettings, setSetting } from "@/lib/indexeddb/repositories/settings";

describe("settings", () => {
  it("returns defaults and persists overrides", async () => {
    const db = new AppDB("test-settings");
    expect(await getSettings(db)).toEqual(DEFAULT_SETTINGS);
    await setSetting(db, "dailyNewCards", 5);
    expect((await getSettings(db)).dailyNewCards).toBe(5);
    expect((await getSettings(db)).dailyReviewLimit).toBe(DEFAULT_SETTINGS.dailyReviewLimit);
  });
});
