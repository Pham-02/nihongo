"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LevelTabs } from "@/components/features/level-tabs";
import { AudioButton } from "@/components/features/audio-button";
import { Furigana } from "@/components/features/furigana";
import { LoadError, Loading } from "@/components/features/list-states";
import { useData } from "@/hooks/use-data";
import { getDb } from "@/lib/indexeddb/db";
import { loadGrammar, loadVocab } from "@/lib/japanese-data/loaders";
import { logActivity } from "@/lib/study/sessions";
import { makeChoices, shuffle } from "@/lib/study/quizzes";
import { cn } from "@/lib/utils";
import type { JlptLevel } from "@/types/content";

interface Item {
  ja: string;
  furigana?: string;
  en: string;
  vocabNote?: string;
  grammarNote?: string;
}

const SET_SIZE = 6;

function ReadingSet({ pool, round }: { pool: Item[]; round: number }) {
  const [furi, setFuri] = useState(true);
  const [tr, setTr] = useState(false);
  const started = useRef(new Date());
  const logged = useRef(false);
  const set = useMemo(() => {
    const items = shuffle(pool.filter((i) => i.furigana)).slice(0, SET_SIZE);
    const allEn = pool.map((i) => i.en);
    return items.map((i) => ({ ...i, ...makeChoices(i.en, allEn) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool, round]);
  const [picked, setPicked] = useState<Record<number, number>>({});

  useEffect(() => {
    if (!logged.current && set.length && Object.keys(picked).length === set.length) {
      logged.current = true;
      void logActivity(getDb(), "reading", started.current, set.length);
    }
  }, [picked, set.length]);

  const correct = set.filter((s, i) => picked[i] === s.answer).length;
  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-4 text-sm">
          <label><input type="checkbox" checked={furi} onChange={(e) => setFuri(e.target.checked)} /> Furigana</label>
          <label><input type="checkbox" checked={tr} onChange={(e) => setTr(e.target.checked)} /> Show all translations</label>
        </div>
        <span className="text-sm text-muted">Correct: {correct} / {Object.keys(picked).length} answered</span>
      </Card>
      {set.map((s, i) => (
        <Card key={`${round}-${i}`} className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="text-2xl leading-[2.4]"><Furigana markup={s.furigana} fallback={s.ja} show={furi} /></div>
            <AudioButton text={s.ja} />
          </div>
          {(s.vocabNote || s.grammarNote) && (
            <p className="text-sm text-muted">{s.vocabNote && <>Vocabulary: {s.vocabNote}. </>}{s.grammarNote && <>Grammar: {s.grammarNote}.</>}</p>
          )}
          <p className="text-sm font-medium">What does this sentence mean?</p>
          <div className="grid gap-2">
            {s.choices.map((c, idx) => {
              const has = picked[i] !== undefined;
              const state = !has ? "" : idx === s.answer ? "border-accent bg-accent/15" : idx === picked[i] ? "border-warn bg-warn/10" : "opacity-60";
              return (
                <button key={idx} disabled={has} onClick={() => setPicked({ ...picked, [i]: idx })}
                  className={cn("rounded-md border border-line bg-surface px-3 py-2 text-left text-sm", state)}>{c}</button>
              );
            })}
          </div>
          {tr && <p className="text-sm text-muted">{s.en}</p>}
        </Card>
      ))}
    </div>
  );
}

export default function ReadingPage() {
  const [level, setLevel] = useState<JlptLevel>("N5");
  const [round, setRound] = useState(0);
  const { data, error, loading } = useData(async () => {
    const [v, g] = await Promise.all([loadVocab(level), loadGrammar(level)]);
    const items: Item[] = [
      ...v.flatMap((e) => (e.examples ?? []).slice(0, 1).map((ex) => ({
        ja: ex.ja, furigana: ex.furigana, en: ex.en, vocabNote: `${e.word} (${e.reading}) – ${e.meanings[0]}`,
      }))),
      ...g.flatMap((e) => e.examples.slice(0, 1).map((ex) => ({
        ja: ex.ja, furigana: ex.furigana, en: ex.en, grammarNote: `${e.pattern} – ${e.meaning}`,
      }))),
    ];
    return items;
  }, [level]);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Reading</h1>
      <p className="text-sm text-muted">
        Short sentence sets by JLPT level, built from real example sentences (Tatoeba, CC BY 2.0 FR). Read first, then check your understanding.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <LevelTabs value={level} onChange={(l) => { setLevel(l); setRound((r) => r + 1); }} />
        <Button variant="outline" onClick={() => setRound((r) => r + 1)}>New set</Button>
      </div>
      {loading ? <Loading what="sentences" /> : error ? <LoadError message={error} /> : <ReadingSet pool={data!} round={round} />}
    </div>
  );
}
