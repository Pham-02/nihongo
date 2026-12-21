export interface RubySegment {
  text: string;
  ruby?: string;
}

/** Parse OpenJLPT furigana markup: "{会|あ}いましょう" */
export function parseFurigana(markup: string): RubySegment[] {
  const out: RubySegment[] = [];
  const re = /\{([^|}]+)\|([^}]+)\}/g;
  let last = 0;
  for (const m of markup.matchAll(re)) {
    if (m.index! > last) out.push({ text: markup.slice(last, m.index) });
    out.push({ text: m[1], ruby: m[2] });
    last = m.index! + m[0].length;
  }
  if (last < markup.length) out.push({ text: markup.slice(last) });
  return out;
}
