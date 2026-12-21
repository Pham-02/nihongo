"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LevelTabs } from "@/components/features/level-tabs";
import { AddToStudy } from "@/components/features/add-to-study";
import { AudioButton } from "@/components/features/audio-button";
import { Furigana } from "@/components/features/furigana";
import { LoadError, Loading } from "@/components/features/list-states";
import { QuizPanel } from "@/components/features/quiz-panel";
import { useData } from "@/hooks/use-data";
import { loadAllVocab, loadPos, loadVocab, vocabContentId } from "@/lib/japanese-data/loaders";
import { kanjiIn } from "@/lib/japanese-data/text";
import { vocabQuiz } from "@/lib/study/quizzes";
import type { JlptLevel, VocabEntry } from "@/types/content";

const PAGE = 100;

function Detail({ id }: { id: string }) {
  const all = useData(loadAllVocab);
  const pos = useData(loadPos);
  const [furi, setFuri] = useState(true);
  const [tr, setTr] = useState(true);
  if (all.loading) return <Loading what="word" />;
  if (all.error) return <LoadError message={all.error} />;
  const v = all.data!.find((e) => e.id === id);
  if (!v) return <p>Word not found.</p>;
  const kanji = kanjiIn(v.word);
  const related = kanji.length
    ? all.data!.filter((e) => e.id !== v.id && e.word.includes(kanji[0])).slice(0, 8)
    : [];

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div lang="ja" className="text-5xl">{v.word}</div>
          <div lang="ja" className="mt-1 text-xl">{v.reading} <span className="text-base text-muted">{v.romaji}</span></div>
        </div>
        <div className="text-right text-sm text-muted">
          <div>{v.level}</div>
          <div>{(v.pos ?? []).map((p) => pos.data?.[p] ?? p).join(", ")}</div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <AudioButton text={v.reading} />
        <AddToStudy type="vocab" ids={[vocabContentId(v)]} />
      </div>
      <ul className="list-inside list-disc">
        {v.meanings.map((m) => <li key={m}>{m}</li>)}
      </ul>
      {!!kanji.length && (
        <p className="text-sm">
          Kanji:{" "}
          {kanji.map((k) => (
            <Link key={k} href={`/kanji/?c=${encodeURIComponent(k)}`} lang="ja" className="mr-2 text-xl underline">{k}</Link>
          ))}
        </p>
      )}
      {!!v.examples?.length && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-medium">Examples</h3>
            <span className="flex gap-3 text-sm">
              <label><input type="checkbox" checked={furi} onChange={(e) => setFuri(e.target.checked)} /> Furigana</label>
              <label><input type="checkbox" checked={tr} onChange={(e) => setTr(e.target.checked)} /> Translation</label>
            </span>
          </div>
          {v.examples.map((ex, i) => (
            <div key={i} className="rounded-md border border-line p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="text-lg leading-loose"><Furigana markup={ex.furigana} fallback={ex.ja} show={furi} /></div>
                <AudioButton text={ex.ja} />
              </div>
              {tr && <p className="text-sm text-muted">{ex.en}</p>}
            </div>
          ))}
          <p className="text-xs text-muted">Sentences from Tatoeba (CC BY 2.0 FR).</p>
        </div>
      )}
      {!!related.length && (
        <div>
          <h3 className="font-medium">Related words (share {kanji[0]})</h3>
          <div className="mt-1 flex flex-wrap gap-2">
            {related.map((r) => (
              <Link key={r.id} href={`/vocabulary/?id=${r.id}`} lang="ja" className="rounded-md border border-line px-2 py-1 text-sm">
                {r.word} <span className="text-muted">{r.meanings[0]}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}

function List({ level }: { level: JlptLevel }) {
  const { data, error, loading } = useData(() => loadVocab(level), [level]);
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(PAGE);
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!data) return [];
    return s
      ? data.filter((e) => e.word.includes(s) || e.reading.includes(s) || e.romaji.includes(s) || e.meanings.some((m) => m.toLowerCase().includes(s)))
      : data;
  }, [data, q]);

  if (loading) return <Loading what="vocabulary" />;
  if (error) return <LoadError message={error} />;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={q}
          onChange={(e) => { setQ(e.target.value); setShown(PAGE); }}
          placeholder={`Search ${data!.length} ${level} words`}
          aria-label="Filter words"
          className="min-h-10 flex-1 rounded-md border border-line bg-surface px-3"
        />
        <AddToStudy type="vocab" ids={filtered.map(vocabContentId)} label={`Add ${filtered.length} to study`} />
      </div>
      <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
        {filtered.slice(0, shown).map((e: VocabEntry) => (
          <li key={e.id}>
            <Link href={`/vocabulary/?id=${e.id}`} className="flex items-baseline gap-3 px-4 py-2.5 hover:bg-paper">
              <span lang="ja" className="w-28 shrink-0 text-lg">{e.word}</span>
              <span lang="ja" className="w-28 shrink-0 text-sm text-muted">{e.reading}</span>
              <span className="truncate text-sm">{e.meanings.join("; ")}</span>
            </Link>
          </li>
        ))}
      </ul>
      {shown < filtered.length && <Button variant="outline" onClick={() => setShown(shown + PAGE)}>Show more</Button>}
      <QuizPanel
        modes={[
          { id: "jp-en", label: "Japanese → English", build: () => vocabQuiz(data!, "jp-en") },
          { id: "en-jp", label: "English → Japanese", build: () => vocabQuiz(data!, "en-jp") },
          { id: "reading", label: "Reading", build: () => vocabQuiz(data!, "reading") },
          { id: "audio", label: "Listening", build: () => vocabQuiz(data!, "audio") },
        ]}
      />
    </div>
  );
}

function Inner() {
  const id = useSearchParams().get("id");
  const [level, setLevel] = useState<JlptLevel>("N5");
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Vocabulary</h1>
      {id && (
        <>
          <Link href="/vocabulary/" className="text-sm underline">← Back to list</Link>
          <Detail id={id} />
        </>
      )}
      <LevelTabs value={level} onChange={setLevel} />
      <List level={level} />
    </div>
  );
}

export default function VocabularyPage() {
  return <Suspense fallback={<Loading />}><Inner /></Suspense>;
}
