import { describe, expect, it } from "vitest";
import { ALL_KANA, HIRAGANA, KATAKANA } from "@/lib/japanese-data/kana";
import { parseFurigana } from "@/lib/japanese-data/furigana";

describe("kana tables", () => {
  it("has the standard counts", () => {
    const count = (g: string) => HIRAGANA.filter((k) => k.group === g).length;
    expect(count("basic")).toBe(46);
    expect(count("dakuten")).toBe(20);
    expect(count("handakuten")).toBe(5);
    expect(count("yoon")).toBe(33);
    expect(KATAKANA).toHaveLength(HIRAGANA.length);
  });
  it("uses Hepburn romaji", () => {
    const r = (c: string) => ALL_KANA.find((k) => k.char === c)?.romaji;
    expect([r("し"), r("ち"), r("つ"), r("ふ"), r("を"), r("じゃ"), r("シ"), r("キョ")]).toEqual(["shi", "chi", "tsu", "fu", "wo", "ja", "shi", "kyo"]);
  });
  it("has no duplicate characters per script", () => {
    expect(new Set(HIRAGANA.map((k) => k.char)).size).toBe(HIRAGANA.length);
  });
});

describe("furigana", () => {
  it("parses markup into ruby segments", () => {
    expect(parseFurigana("{会|あ}いましょう")).toEqual([{ text: "会", ruby: "あ" }, { text: "いましょう" }]);
    expect(parseFurigana("plain")).toEqual([{ text: "plain" }]);
  });
});
