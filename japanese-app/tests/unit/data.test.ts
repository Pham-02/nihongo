import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { dictSchema, grammarSchema, kanjiSchema, vocabSchema } from "@/lib/japanese-data/schemas";
import { LEVELS } from "@/types/content";

const read = (f: string) => JSON.parse(readFileSync(`public/data/${f}`, "utf8"));

describe("shipped datasets", () => {
  for (const lv of LEVELS.map((l) => l.toLowerCase())) {
    it(`vocab, kanji and grammar ${lv} match their schemas`, () => {
      const v = read(`vocab-${lv}.json`);
      const k = read(`kanji-${lv}.json`);
      const g = read(`grammar-${lv}.json`);
      expect(v.length && k.length && g.length).toBeTruthy();
      v.forEach((e: unknown) => vocabSchema.parse(e));
      k.forEach((e: unknown) => kanjiSchema.parse(e));
      g.forEach((e: unknown) => grammarSchema.parse(e));
    });
  }

  it("has unique vocabulary ids across levels", () => {
    const ids = LEVELS.flatMap((l) => read(`vocab-${l.toLowerCase()}.json`).map((e: { id: string }) => e.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("dictionary entries are valid", () => {
    const d = read("dictionary.json");
    expect(d.length).toBeGreaterThan(20000);
    d.forEach((e: unknown) => dictSchema.parse(e));
  });

  it("has stroke data for every kanji", () => {
    const strokes = read("strokes.json");
    for (const l of LEVELS) for (const k of read(`kanji-${l.toLowerCase()}.json`)) expect(strokes[k.character]?.length).toBeGreaterThan(0);
  });

  it("manifest lists every dataset file", () => {
    const m = read("manifest.json");
    expect(m.datasets.length).toBe(17);
    expect(m.generatedAt).toBeTruthy();
  });
});
