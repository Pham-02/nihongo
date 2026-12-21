import { BASE_PATH } from "@/lib/utils";
import {
  LEVELS,
  type DataManifest,
  type DictEntry,
  type GrammarEntry,
  type JlptLevel,
  type KanjiEntry,
  type VocabEntry,
} from "@/types/content";

const cache = new Map<string, Promise<unknown>>();

/** Fetch a static dataset once and reuse it. Files are cached offline by the service worker. */
function fetchJson<T>(file: string): Promise<T> {
  let p = cache.get(file) as Promise<T> | undefined;
  if (!p) {
    p = fetch(`${BASE_PATH}/data/${file}`).then((res) => {
      if (!res.ok) throw new Error(`Could not load ${file} (${res.status})`);
      return res.json() as Promise<T>;
    });
    p.catch(() => cache.delete(file)); // allow retry after a failure
    cache.set(file, p);
  }
  return p;
}

const lv = (l: JlptLevel) => l.toLowerCase();

export const loadManifest = () => fetchJson<DataManifest>("manifest.json");
export const loadPos = () => fetchJson<Record<string, string>>("pos.json");
export const loadVocab = (l: JlptLevel) => fetchJson<VocabEntry[]>(`vocab-${lv(l)}.json`);
export const loadKanji = (l: JlptLevel) => fetchJson<KanjiEntry[]>(`kanji-${lv(l)}.json`);
export const loadGrammar = (l: JlptLevel) => fetchJson<GrammarEntry[]>(`grammar-${lv(l)}.json`);
export const loadStrokes = () => fetchJson<Record<string, string[]>>("strokes.json");
export const loadDictionary = () => fetchJson<DictEntry[]>("dictionary.json");

const flat = async <T>(f: (l: JlptLevel) => Promise<T[]>) =>
  (await Promise.all(LEVELS.map(f))).flat();
export const loadAllVocab = () => flat(loadVocab);
export const loadAllKanji = () => flat(loadKanji);
export const loadAllGrammar = () => flat(loadGrammar);

export interface ContentIndex {
  vocab: Map<string, VocabEntry>;
  kanji: Map<string, KanjiEntry>;
  grammar: Map<string, GrammarEntry>;
}

/** Everything keyed by content id, used to render flashcards and statistics. */
export async function loadIndex(): Promise<ContentIndex> {
  const [v, k, g] = await Promise.all([loadAllVocab(), loadAllKanji(), loadAllGrammar()]);
  return {
    vocab: new Map(v.map((e) => [e.id, e])),
    kanji: new Map(k.map((e) => [e.character, e])),
    grammar: new Map(g.map((e) => [e.id, e])),
  };
}

export const vocabContentId = (e: VocabEntry) => `vocab:${e.id}`;
export const kanjiContentId = (e: KanjiEntry) => `kanji:${e.character}`;
export const grammarContentId = (e: GrammarEntry) => `grammar:${e.id}`;
