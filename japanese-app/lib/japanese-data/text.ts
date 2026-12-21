export const KANJI_RE = /[㐀-䶿一-鿿々]/g;
export const kanjiIn = (s: string): string[] => [...new Set(s.match(KANJI_RE) ?? [])];
