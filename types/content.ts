// Shapes of the static, read-only datasets in public/data/ (see scripts/import-data.mjs).

export type JlptLevel = "N5" | "N4" | "N3" | "N2" | "N1";
export const LEVELS: JlptLevel[] = ["N5", "N4", "N3", "N2", "N1"];

export interface DatasetInfo {
  file: string;
  version: string;
  source: string;
  license: string;
  retrievedAt: string;
  entries: number;
}

export interface DataManifest {
  schemaVersion: number;
  generatedAt: string | null;
  datasets: DatasetInfo[];
}

export interface Example {
  ja: string;
  /** Furigana markup: {漢字|かんじ} */
  furigana?: string;
  en: string;
  tatoeba_id?: number;
}

export interface VocabEntry {
  id: string;
  word: string;
  reading: string;
  romaji: string;
  meanings: string[];
  level: JlptLevel;
  pos?: string[];
  jmdict_id?: number;
  examples?: Example[];
}

export interface KanjiEntry {
  character: string;
  level: JlptLevel;
  strokes: number;
  grade: number | null;
  freq: number | null;
  radical: string;
  radical_number: number;
  onyomi: string[];
  kunyomi: string[];
  meanings: string[];
  nanori?: string[];
  words?: string[];
}

export interface GrammarEntry {
  id: string;
  pattern: string;
  romaji: string;
  level: JlptLevel;
  meaning: string;
  formation: string;
  examples: Example[];
  tags: string[];
  notes?: string;
}

export interface DictEntry {
  i: number;
  k: string[];
  r: string[];
  s: { p: string[]; g: string[] }[];
}

export interface KanaEntry {
  char: string;
  romaji: string;
  script: "hiragana" | "katakana";
  group: "basic" | "dakuten" | "handakuten" | "yoon";
}
