import { isJapanese, toHiragana, toKana } from "wanakana";
import type { DictEntry } from "@/types/content";

export interface SearchHit {
  entry: DictEntry;
  score: number;
}

const hira = (s: string) => toHiragana(s);

function textScore(target: string, q: string): number {
  if (target === q) return 0;
  if (target.startsWith(q)) return 1;
  if (target.includes(q)) return 2;
  return Infinity;
}

/**
 * Search by kanji, kana, romaji or English. Lower score = better match.
 * Romaji is interpreted both as English text and as a Japanese reading.
 */
export function searchDictionary(entries: DictEntry[], query: string, limit = 50): SearchHit[] {
  const q = query.trim();
  if (!q) return [];
  const japanese = isJapanese(q);
  const qHira = japanese ? hira(q) : hira(toKana(q.toLowerCase()));
  const qEn = q.toLowerCase();
  const hits: SearchHit[] = [];

  for (const entry of entries) {
    let best = Infinity;
    if (japanese) {
      for (const k of entry.k) best = Math.min(best, textScore(k, q));
      for (const r of entry.r) best = Math.min(best, textScore(hira(r), qHira));
    } else {
      // reading typed in romaji (e.g. "taberu"): slightly behind exact English matches
      for (const r of entry.r) best = Math.min(best, textScore(hira(r), qHira) + 0.5);
      for (const s of entry.s) {
        for (const g of s.g) {
          const gl = g.toLowerCase();
          let sc = Infinity;
          if (gl === qEn || gl === `to ${qEn}`) sc = 0;
          else if (gl.startsWith(qEn)) sc = 1;
          else if (new RegExp(`\\b${qEn.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(gl)) sc = 2;
          best = Math.min(best, sc);
        }
      }
    }
    if (best < Infinity) hits.push({ entry, score: best });
  }
  // stable sort: dataset order already puts common words first within a score
  return hits.sort((a, b) => a.score - b.score).slice(0, limit);
}
