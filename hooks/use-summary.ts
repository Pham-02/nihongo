"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { getDb } from "@/lib/indexeddb/db";
import { computeSummary } from "@/lib/study/summary";

export const useSummary = () => useLiveQuery(() => computeSummary(getDb()), []);
