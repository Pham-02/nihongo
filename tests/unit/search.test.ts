import { describe, expect, it } from "vitest";
import { searchDictionary } from "@/lib/japanese-data/search";
import type { DictEntry } from "@/types/content";

const d: DictEntry[] = [
  { i: 1, k: ["食べる"], r: ["たべる"], s: [{ p: ["v1"], g: ["to eat"] }] },
  { i: 2, k: ["猫"], r: ["ねこ"], s: [{ p: ["n"], g: ["cat"] }] },
  { i: 3, k: ["水"], r: ["みず"], s: [{ p: ["n"], g: ["water", "fluid"] }] },
  { i: 4, k: ["食事"], r: ["しょくじ"], s: [{ p: ["n"], g: ["meal"] }] },
  { i: 5, k: [], r: ["ネコ"], s: [{ p: ["n"], g: ["cat (katakana)"] }] },
];
const ids = (q: string) => searchDictionary(d, q).map((h) => h.entry.i);

describe("dictionary search", () => {
  it("finds by kanji, kana and romaji", () => {
    expect(ids("猫")[0]).toBe(2);
    expect(ids("たべる")[0]).toBe(1);
    expect(ids("taberu")[0]).toBe(1);
    expect(ids("neko")).toEqual(expect.arrayContaining([2, 5]));
  });
  it("matches katakana readings from hiragana input", () => {
    expect(ids("ねこ")).toEqual(expect.arrayContaining([2, 5]));
  });
  it("finds by English, ranking exact matches first", () => {
    expect(ids("cat")[0]).toBe(2);
    expect(ids("eat")[0]).toBe(1); // "to eat" counts as an exact verb match
    expect(ids("water")).toEqual([3]);
  });
  it("supports prefix search and empty queries", () => {
    expect(ids("食")).toEqual(expect.arrayContaining([1, 4]));
    expect(ids("   ")).toEqual([]);
    expect(ids("zzzz")).toEqual([]);
  });
});
