"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { getDb } from "@/lib/indexeddb/db";
import { DEFAULT_SETTINGS, getSettings, type AppSettings } from "@/lib/indexeddb/repositories/settings";

export function useSettings(): AppSettings {
  return useLiveQuery(() => getSettings(getDb()), []) ?? DEFAULT_SETTINGS;
}
