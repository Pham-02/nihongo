import type { GrammarEntry, KanaEntry, KanjiEntry, VocabEntry } from "@/types/content";

export interface QuizQuestion {
  id: string;
  prompt: string;
  promptSub?: string;
  /** Text to speak (audio questions autoplay it). */
  audio?: string;
  choices: string[];
  answer: number;
  explanation?: string;
  /** Show the prompt in large Japanese type. */
  large?: boolean;
}

export type Rng = () => number;

export function shuffle<T>(arr: readonly T[], rng: Rng = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Correct answer plus up to `n-1` distinct distractors, shuffled. */
export function makeChoices(correct: string, pool: readonly string[], n = 4, rng: Rng = Math.random) {
  const distractors = shuffle([...new Set(pool.filter((p) => p && p !== correct))], rng).slice(0, n - 1);
  const choices = shuffle([correct, ...distractors], rng);
  return { choices, answer: choices.indexOf(correct) };
}

const take = <T,>(items: readonly T[], n: number, rng: Rng) => shuffle(items, rng).slice(0, n);
const meaningText = (m: string[]) => m.slice(0, 2).join("; ");

export type KanaQuizMode = "char-romaji" | "romaji-char" | "audio";
export function kanaQuiz(entries: KanaEntry[], mode: KanaQuizMode, n = 10, rng: Rng = Math.random): QuizQuestion[] {
  return take(entries, n, rng).map((k) => {
    if (mode === "romaji-char") {
      return { id: k.char, prompt: k.romaji, promptSub: "Which character is this?", large: false,
        ...makeChoices(k.char, entries.map((e) => e.char), 4, rng) };
    }
    return {
      id: k.char,
      prompt: mode === "audio" ? "🔊" : k.char,
      promptSub: mode === "audio" ? "Listen and choose the romaji" : "How is it read?",
      audio: mode === "audio" ? k.char : undefined,
      large: true,
      ...makeChoices(k.romaji, entries.map((e) => e.romaji), 4, rng),
    };
  });
}

export type VocabQuizMode = "jp-en" | "en-jp" | "reading" | "audio";
export function vocabQuiz(entries: VocabEntry[], mode: VocabQuizMode, n = 10, rng: Rng = Math.random): QuizQuestion[] {
  return take(entries, n, rng).map((v) => {
    const detail = `${v.word} (${v.reading}): ${v.meanings.join("; ")}`;
    switch (mode) {
      case "jp-en":
        return { id: v.id, prompt: v.word, promptSub: "What does it mean?", large: true, explanation: detail,
          ...makeChoices(meaningText(v.meanings), entries.map((e) => meaningText(e.meanings)), 4, rng) };
      case "en-jp":
        return { id: v.id, prompt: meaningText(v.meanings), promptSub: "Which Japanese word is this?", explanation: detail,
          ...makeChoices(v.word, entries.map((e) => e.word), 4, rng) };
      case "reading":
        return { id: v.id, prompt: v.word, promptSub: "How is it read?", large: true, explanation: detail,
          ...makeChoices(v.reading, entries.map((e) => e.reading), 4, rng) };
      case "audio":
        return { id: v.id, prompt: "🔊", promptSub: "Listen and choose the word", audio: v.reading, large: true, explanation: detail,
          ...makeChoices(v.word, entries.map((e) => e.word), 4, rng) };
    }
  });
}

export type KanjiQuizMode = "meaning" | "reading";
export function kanjiQuiz(entries: KanjiEntry[], mode: KanjiQuizMode, n = 10, rng: Rng = Math.random): QuizQuestion[] {
  const usable = mode === "meaning" ? entries : entries.filter((k) => k.onyomi.length || k.kunyomi.length);
  const readings = (k: KanjiEntry) => [...k.kunyomi, ...k.onyomi];
  const allReadings = new Set(usable.flatMap(readings));
  return take(usable, n, rng).map((k) => {
    if (mode === "meaning") {
      return { id: k.character, prompt: k.character, promptSub: "What does it mean?", large: true,
        explanation: `${k.character}: ${k.meanings.join(", ")}`,
        ...makeChoices(meaningText(k.meanings), entries.map((e) => meaningText(e.meanings)), 4, rng) };
    }
    const own = new Set(readings(k));
    const correct = readings(k)[0];
    return { id: k.character, prompt: k.character, promptSub: "Which is a reading of this kanji?", large: true,
      explanation: `${k.character}: ${[...own].join("、 ")}`,
      ...makeChoices(correct, [...allReadings].filter((r) => !own.has(r)), 4, rng) };
  });
}

export function grammarQuiz(entries: GrammarEntry[], n = 10, rng: Rng = Math.random): QuizQuestion[] {
  const withEx = entries.filter((g) => g.examples.length);
  const allEn = withEx.flatMap((g) => g.examples.map((e) => e.en));
  return take(withEx, n, rng).map((g) => {
    const ex = g.examples[Math.floor(rng() * g.examples.length)];
    return { id: g.id, prompt: ex.ja, promptSub: "Which translation is correct?", large: true,
      explanation: `${g.pattern}: ${g.meaning}`,
      ...makeChoices(ex.en, allEn, 4, rng) };
  });
}
