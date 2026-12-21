"use client";

import { useEffect } from "react";
import { AudioButton } from "./audio-button";
import { Furigana } from "./furigana";
import { speak } from "@/lib/audio/audio-service";
import { ALL_KANA } from "@/lib/japanese-data/kana";
import type { ContentIndex } from "@/lib/japanese-data/loaders";
import type { FlashcardRecord } from "@/types/progress";

export interface CardFace {
  front: React.ReactNode;
  back: React.ReactNode;
  /** Text spoken automatically when the card appears. */
  autoplay?: string;
}

const big = (s: string) => <div lang="ja" className="text-6xl">{s}</div>;
const sub = (s: React.ReactNode) => <div className="text-lg text-muted">{s}</div>;

/** Builds front/back for a card from static content. Returns null if the content is gone. */
export function buildFace(card: FlashcardRecord, index: ContentIndex): CardFace | null {
  const key = card.contentId.slice(card.contentId.indexOf(":") + 1);

  if (card.contentType === "kana") {
    const k = ALL_KANA.find((e) => e.char === key);
    if (!k) return null;
    return { front: big(k.char), back: <div className="space-y-1">{big(k.char)}<div className="text-2xl">{k.romaji}</div></div>, autoplay: k.char };
  }

  if (card.contentType === "vocab") {
    const v = index.vocab.get(key);
    if (!v) return null;
    const ex = v.examples?.[0];
    const answer = (
      <div className="space-y-2">
        {big(v.word)}
        <div lang="ja" className="text-xl">{v.reading} <span className="text-base text-muted">{v.romaji}</span></div>
        <div>{v.meanings.join("; ")}</div>
        {ex && <div className="pt-2 text-left text-sm"><div className="text-lg"><Furigana markup={ex.furigana} fallback={ex.ja} /></div><div className="text-muted">{ex.en}</div></div>}
      </div>
    );
    switch (card.template) {
      case "en-to-jp":
        return { front: <div className="text-2xl">{v.meanings.join("; ")}</div>, back: answer };
      case "jp-to-reading":
        return { front: big(v.word), back: <div lang="ja" className="text-3xl">{v.reading}<div className="text-base text-muted">{v.romaji}</div></div>, autoplay: v.reading };
      case "audio-to-word":
        return { front: <div className="space-y-2"><div className="text-5xl">🔊</div>{sub("Listen, then recall the word")}<AudioButton text={v.reading} label="Play again" /></div>, back: answer, autoplay: v.reading };
      default:
        return { front: big(v.word), back: answer };
    }
  }

  if (card.contentType === "kanji") {
    const k = index.kanji.get(key);
    if (!k) return null;
    if (card.template === "kanji-reading") {
      return {
        front: <div>{big(k.character)}{sub("Readings?")}</div>,
        back: (
          <div className="space-y-1" lang="ja">
            {big(k.character)}
            {!!k.onyomi.length && <div>On: {k.onyomi.join("、 ")}</div>}
            {!!k.kunyomi.length && <div>Kun: {k.kunyomi.join("、 ")}</div>}
          </div>
        ),
      };
    }
    return { front: <div>{big(k.character)}{sub("Meaning?")}</div>, back: <div className="space-y-1">{big(k.character)}<div className="text-xl">{k.meanings.join(", ")}</div></div> };
  }

  const g = index.grammar.get(key);
  if (!g) return null;
  const ex = g.examples[0];
  return {
    front: <div lang="ja" className="text-4xl">{g.pattern}</div>,
    back: (
      <div className="space-y-2">
        <div lang="ja" className="text-3xl">{g.pattern}</div>
        <div className="text-lg">{g.meaning}</div>
        <div lang="ja" className="text-sm text-muted">{g.formation}</div>
        {ex && <div className="text-left text-sm"><div className="text-lg"><Furigana markup={ex.furigana} fallback={ex.ja} /></div><div className="text-muted">{ex.en}</div></div>}
      </div>
    ),
  };
}

export function CardView({ face, revealed }: { face: CardFace; revealed: boolean }) {
  useEffect(() => {
    if (face.autoplay) void speak(face.autoplay);
  }, [face]);
  return (
    <div className="flex min-h-56 flex-col items-center justify-center rounded-lg border border-line bg-surface p-6 text-center" aria-live="polite">
      {revealed ? face.back : face.front}
    </div>
  );
}
