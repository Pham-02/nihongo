import { describe, expect, it } from "vitest";
import { grammarQuiz, kanaQuiz, kanjiQuiz, makeChoices, vocabQuiz } from "@/lib/study/quizzes";
import { HIRAGANA } from "@/lib/japanese-data/kana";
import type { GrammarEntry, KanjiEntry, VocabEntry } from "@/types/content";

let seed = 7;
const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const vocab = (n: number): VocabEntry[] =>
  Array.from({ length: n }, (_, i) => ({ id: `v${i}`, word: `語${i}`, reading: `ご${i}`, romaji: `go${i}`, meanings: [`meaning ${i}`], level: "N5", pos: [] }));
const kanji = (n: number): KanjiEntry[] =>
  Array.from({ length: n }, (_, i) => ({ character: String.fromCharCode(0x4e00 + i), level: "N5", strokes: 3, grade: 1, freq: null, radical: "一", radical_number: 1,
    onyomi: [`オン${i}`], kunyomi: [`くん${i}`], meanings: [`m${i}`], nanori: [], words: [] }));

function valid(qs: { choices: string[]; answer: number }[]) {
  for (const q of qs) {
    expect(q.answer).toBeGreaterThanOrEqual(0);
    expect(new Set(q.choices).size).toBe(q.choices.length); // no duplicate options
  }
}

describe("quiz generators", () => {
  it("makeChoices puts the correct answer at the reported index", () => {
    const { choices, answer } = makeChoices("a", ["a", "b", "c", "d", "e"], 4, rng);
    expect(choices[answer]).toBe("a");
    expect(choices).toHaveLength(4);
  });

  it("builds valid kana quizzes in every mode", () => {
    for (const mode of ["char-romaji", "romaji-char", "audio"] as const) valid(kanaQuiz(HIRAGANA, mode, 10, rng));
    expect(kanaQuiz(HIRAGANA, "audio", 3, rng)[0].audio).toBeTruthy();
  });

  it("builds valid vocabulary quizzes in every mode", () => {
    const v = vocab(20);
    for (const mode of ["jp-en", "en-jp", "reading", "audio"] as const) {
      const qs = vocabQuiz(v, mode, 8, rng);
      expect(qs).toHaveLength(8);
      valid(qs);
    }
  });

  it("kanji reading questions only offer a distractor that is not a real reading", () => {
    const k = kanji(12);
    for (const q of kanjiQuiz(k, "reading", 10, rng)) {
      const own = k.find((e) => e.character === q.id)!;
      const real = [...own.kunyomi, ...own.onyomi];
      q.choices.forEach((c, i) => expect(real.includes(c)).toBe(i === q.answer));
    }
    valid(kanjiQuiz(k, "meaning", 10, rng));
  });

  it("grammar quiz asks for the translation of an example", () => {
    const g: GrammarEntry[] = Array.from({ length: 8 }, (_, i) => ({ id: `g${i}`, pattern: `〜${i}`, romaji: "", level: "N5", meaning: "m", formation: "", tags: [], notes: "",
      examples: [{ ja: `文${i}`, en: `sentence ${i}` }] }));
    const qs = grammarQuiz(g, 5, rng);
    valid(qs);
    expect(qs[0].choices[qs[0].answer]).toMatch(/^sentence/);
  });

  it("returns fewer questions when there are not enough items", () => {
    expect(vocabQuiz(vocab(2), "jp-en", 10, rng)).toHaveLength(2);
    expect(vocabQuiz([], "jp-en", 10, rng)).toHaveLength(0);
  });
});
