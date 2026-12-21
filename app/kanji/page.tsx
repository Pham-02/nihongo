"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { LevelTabs } from "@/components/features/level-tabs";
import { AddToStudy } from "@/components/features/add-to-study";
import { AudioButton } from "@/components/features/audio-button";
import { DrawPad } from "@/components/features/draw-pad";
import { Furigana } from "@/components/features/furigana";
import { LoadError, Loading } from "@/components/features/list-states";
import { QuizPanel } from "@/components/features/quiz-panel";
import { StrokeOrder } from "@/components/features/stroke-order";
import { useData } from "@/hooks/use-data";
import { kanjiContentId, loadAllKanji, loadAllVocab, loadKanji } from "@/lib/japanese-data/loaders";
import { kanjiQuiz } from "@/lib/study/quizzes";
import type { JlptLevel } from "@/types/content";

function Detail({ char }: { char: string }) {
  const kanji = useData(loadAllKanji);
  const vocab = useData(loadAllVocab);
  if (kanji.loading) return <Loading what="kanji" />;
  if (kanji.error) return <LoadError message={kanji.error} />;
  const k = kanji.data!.find((e) => e.character === char);
  if (!k) return <p>Kanji not found.</p>;

  const byWord = new Map((vocab.data ?? []).map((v) => [v.word, v]));
  const compounds = (k.words ?? []).map((w) => ({ word: w, entry: byWord.get(w) }));
  const sentences = (vocab.data ?? [])
    .flatMap((v) => v.examples ?? [])
    .filter((ex) => ex.ja.includes(char))
    .slice(0, 3);
  const pairs = [...k.onyomi.map((r) => ["On", r]), ...k.kunyomi.map((r) => ["Kun", r])];

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap gap-6">
        <div className="space-y-2">
          <div lang="ja" className="text-8xl leading-none">{k.character}</div>
          <StrokeOrder char={k.character} size={180} />
        </div>
        <div className="min-w-56 flex-1 space-y-2">
          <p className="text-lg">{k.meanings.join(", ")}</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted">JLPT</dt><dd>{k.level}</dd>
            <dt className="text-muted">Strokes</dt><dd>{k.strokes}</dd>
            <dt className="text-muted">School grade</dt><dd>{k.grade ?? "not taught in school lists"}</dd>
            <dt className="text-muted">Radical</dt><dd lang="ja">{k.radical} (#{k.radical_number})</dd>
            {k.freq && (<><dt className="text-muted">Frequency rank</dt><dd>{k.freq}</dd></>)}
          </dl>
          <div className="space-y-1">
            {pairs.map(([t, r]) => (
              <div key={t + r} className="flex items-center gap-2" lang="ja">
                <span className="w-8 text-xs text-muted">{t}</span>
                <span className="text-lg">{r}</span>
              </div>
            ))}
            {!pairs.length && <p className="text-sm text-muted">No standard readings listed.</p>}
          </div>
          <AddToStudy type="kanji" ids={[kanjiContentId(k)]} />
        </div>
      </div>
      <div>
        <h3 className="mb-1 font-medium">Writing practice</h3>
        <DrawPad guide={k.character} size={220} />
      </div>
      {!!compounds.length && (
        <div>
          <h3 className="mb-1 font-medium">Compounds</h3>
          <ul className="divide-y divide-line rounded-md border border-line">
            {compounds.map(({ word, entry }) => (
              <li key={word} className="flex items-baseline gap-3 px-3 py-2">
                <span lang="ja" className="w-20 text-lg">
                  {entry ? <Link href={`/vocabulary/?id=${entry.id}`} className="underline">{word}</Link> : word}
                </span>
                {entry && <span lang="ja" className="w-24 text-sm text-muted">{entry.reading}</span>}
                <span className="truncate text-sm">{entry?.meanings.join("; ")}</span>
                {entry && <AudioButton text={entry.reading} />}
              </li>
            ))}
          </ul>
        </div>
      )}
      {!!sentences.length && (
        <div>
          <h3 className="mb-1 font-medium">Example sentences</h3>
          {sentences.map((s, i) => (
            <div key={i} className="mb-2 rounded-md border border-line p-3">
              <div className="text-lg leading-loose"><Furigana markup={s.furigana} fallback={s.ja} /></div>
              <p className="text-sm text-muted">{s.en}</p>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

function Grid({ level }: { level: JlptLevel }) {
  const { data, error, loading } = useData(() => loadKanji(level), [level]);
  const withReadings = useMemo(() => data ?? [], [data]);
  if (loading) return <Loading what="kanji" />;
  if (error) return <LoadError message={error} />;
  return (
    <div className="space-y-3">
      <AddToStudy type="kanji" ids={data!.map(kanjiContentId)} label={`Add all ${data!.length} ${level} kanji`} />
      <div className="grid grid-cols-[repeat(auto-fill,minmax(3.5rem,1fr))] gap-2">
        {data!.map((k) => (
          <Link key={k.character} href={`/kanji/?c=${encodeURIComponent(k.character)}`} lang="ja" aria-label={`${k.character}: ${k.meanings[0]}`}
            className="rounded-md border border-line bg-surface py-2 text-center text-2xl hover:bg-paper">
            {k.character}
          </Link>
        ))}
      </div>
      <QuizPanel
        modes={[
          { id: "m", label: "Meaning", build: () => kanjiQuiz(withReadings, "meaning") },
          { id: "r", label: "Reading", build: () => kanjiQuiz(withReadings, "reading") },
        ]}
      />
    </div>
  );
}

function Inner() {
  const c = useSearchParams().get("c");
  const [level, setLevel] = useState<JlptLevel>("N5");
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Kanji</h1>
      {c && (
        <>
          <Link href="/kanji/" className="text-sm underline">← Back to grid</Link>
          <Detail char={c} />
        </>
      )}
      <LevelTabs value={level} onChange={setLevel} />
      <Grid level={level} />
      <p className="text-xs text-muted">Stroke order: KanjiVG (CC BY-SA 3.0). Readings and meanings: KANJIDIC2 via OpenJLPT.</p>
    </div>
  );
}

export default function KanjiPage() {
  return <Suspense fallback={<Loading />}><Inner /></Suspense>;
}
