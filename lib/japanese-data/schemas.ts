import { z } from "zod";

// Validation for the generated datasets (used by tests and scripts).
const level = z.enum(["N5", "N4", "N3", "N2", "N1"]);
const example = z.object({ ja: z.string().min(1), furigana: z.string().optional(), en: z.string().min(1), tatoeba_id: z.number().optional() });
const japanese = /[぀-ヿ㐀-鿿]/;

export const vocabSchema = z.object({
  id: z.string().min(1),
  word: z.string().min(1),
  reading: z.string().regex(japanese),
  romaji: z.string(),
  meanings: z.array(z.string().min(1)).min(1),
  level,
  pos: z.array(z.string()).optional(),
  jmdict_id: z.number().optional(),
  examples: z.array(example).optional(),
});

export const kanjiSchema = z.object({
  character: z.string().length(1),
  level,
  strokes: z.number().int().min(1).max(40),
  grade: z.number().nullable(),
  freq: z.number().nullable(),
  radical: z.string(),
  radical_number: z.number(),
  onyomi: z.array(z.string()),
  kunyomi: z.array(z.string()),
  meanings: z.array(z.string()),
  nanori: z.array(z.string()).optional(),
  words: z.array(z.string()).optional(),
});

export const grammarSchema = z.object({
  id: z.string().min(1),
  pattern: z.string().min(1),
  romaji: z.string(),
  level,
  meaning: z.string().min(1),
  formation: z.string(),
  examples: z.array(example),
  tags: z.array(z.string()),
  notes: z.string().optional(),
});

export const dictSchema = z.object({
  i: z.number(),
  k: z.array(z.string()),
  r: z.array(z.string()).min(1),
  s: z.array(z.object({ p: z.array(z.string()), g: z.array(z.string()) })).min(1),
});
