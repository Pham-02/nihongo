import { toKatakana, toRomaji } from "wanakana";
import type { KanaEntry } from "@/types/content";

// Standard kana tables. Romaji comes from wanakana (Hepburn), not typed by hand.
const BASIC =
  "あいうえお かきくけこ さしすせそ たちつてと なにぬねの はひふへほ まみむめも やゆよ らりるれろ わをん";
const DAKUTEN = "がぎぐげご ざじずぜぞ だぢづでど ばびぶべぼ";
const HANDAKUTEN = "ぱぴぷぺぽ";
const YOON_BASE = "きしちにひみりぎじびぴ";
const YOON_SMALL = ["ゃ", "ゅ", "ょ"];

const chars = (s: string) => [...s.replace(/\s/g, "")];

function build(): { hiragana: KanaEntry[]; katakana: KanaEntry[] } {
  const hira: Omit<KanaEntry, "script">[] = [
    ...chars(BASIC).map((char) => ({ char, group: "basic" as const })),
    ...chars(DAKUTEN).map((char) => ({ char, group: "dakuten" as const })),
    ...chars(HANDAKUTEN).map((char) => ({ char, group: "handakuten" as const })),
    ...chars(YOON_BASE).flatMap((b) =>
      YOON_SMALL.map((s) => ({ char: b + s, group: "yoon" as const })),
    ),
  ].map((k) => ({ ...k, romaji: toRomaji(k.char) }));

  return {
    hiragana: hira.map((k) => ({ ...k, script: "hiragana" as const })),
    katakana: hira.map((k) => ({
      ...k,
      char: toKatakana(k.char),
      script: "katakana" as const,
    })),
  };
}

const { hiragana, katakana } = build();
export const HIRAGANA = hiragana;
export const KATAKANA = katakana;
export const ALL_KANA = [...hiragana, ...katakana];
export const KANA_GROUPS = ["basic", "dakuten", "handakuten", "yoon"] as const;

export const kanaById = (id: string) => ALL_KANA.find((k) => `kana:${k.char}` === id);
export const kanaContentId = (k: KanaEntry) => `kana:${k.char}`;

export const LONG_VOWEL_NOTE =
  "In katakana a long vowel is written with the prolonged sound mark ー (for example コーヒー). In hiragana the vowel is repeated (おかあさん) or uses い / う (せんせい, くうき).";
