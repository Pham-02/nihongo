"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { LevelTabs } from "@/components/features/level-tabs";
import { AddToStudy } from "@/components/features/add-to-study";
import { AudioButton } from "@/components/features/audio-button";
import { Furigana } from "@/components/features/furigana";
import { LoadError, Loading } from "@/components/features/list-states";
import { QuizPanel } from "@/components/features/quiz-panel";
import { useData } from "@/hooks/use-data";
import { grammarContentId, loadAllGrammar, loadGrammar } from "@/lib/japanese-data/loaders";
import { grammarQuiz } from "@/lib/study/quizzes";
import type { JlptLevel } from "@/types/content";

function Detail({ id }: { id: string }) {
  const { data, error, loading } = useData(loadAllGrammar);
  const [furi, setFuri] = useState(true);
  if (loading) return <Loading what="grammar" />;
  if (error) return <LoadError message={error} />;
  const g = data!.find((e) => e.id === id);
  if (!g) return <p>Grammar point not found.</p>;
  const similar = data!
    .filter((o) => o.id !== g.id && o.tags.some((t) => g.tags.includes(t)))
    .sort((a, b) => b.tags.filter((t) => g.tags.includes(t)).length - a.tags.filter((t) => g.tags.includes(t)).length)
    .slice(0, 6);

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div lang="ja" className="text-4xl">{g.pattern}</div>
          <div className="text-sm text-muted">{g.romaji}</div>
        </div>
        <span className="text-sm text-muted">{g.level}</span>
      </div>
      <p className="text-lg">{g.meaning}</p>
      <dl className="space-y-2 text-sm">
        <div><dt className="font-medium">Formation</dt><dd lang="ja">{g.formation}</dd></div>
        {g.notes && <div><dt className="font-medium">Usage and nuance</dt><dd>{g.notes}</dd></div>}
        {!!g.tags.length && <div><dt className="font-medium">Tags</dt><dd>{g.tags.join(", ")}</dd></div>}
      </dl>
      <AddToStudy type="grammar" ids={[grammarContentId(g)]} />
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="font-medium">Examples</h3>
          <label className="text-sm"><input type="checkbox" checked={furi} onChange={(e) => setFuri(e.target.checked)} /> Furigana</label>
        </div>
        {g.examples.map((ex, i) => (
          <div key={i} className="rounded-md border border-line p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="text-lg leading-loose"><Furigana markup={ex.furigana} fallback={ex.ja} show={furi} /></div>
              <AudioButton text={ex.ja} />
            </div>
            <p className="text-sm text-muted">{ex.en}</p>
          </div>
        ))}
      </div>
      {!!similar.length && (
        <div>
          <h3 className="font-medium">Related patterns (shared tags)</h3>
          <div className="mt-1 flex flex-wrap gap-2">
            {similar.map((s) => (
              <Link key={s.id} href={`/grammar/?id=${s.id}`} lang="ja" className="rounded-md border border-line px-2 py-1 text-sm">
                {s.pattern} <span className="text-muted">({s.level})</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}

function List({ level }: { level: JlptLevel }) {
  const { data, error, loading } = useData(() => loadGrammar(level), [level]);
  const [q, setQ] = useState("");
  if (loading) return <Loading what="grammar" />;
  if (error) return <LoadError message={error} />;
  const s = q.trim().toLowerCase();
  const filtered = s ? data!.filter((g) => g.pattern.includes(s) || g.romaji.toLowerCase().includes(s) || g.meaning.toLowerCase().includes(s)) : data!;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${data!.length} ${level} patterns`} aria-label="Filter grammar"
          className="min-h-10 flex-1 rounded-md border border-line bg-surface px-3" />
        <AddToStudy type="grammar" ids={filtered.map(grammarContentId)} label={`Add ${filtered.length} to study`} />
      </div>
      <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
        {filtered.map((g) => (
          <li key={g.id}>
            <Link href={`/grammar/?id=${g.id}`} className="flex items-baseline gap-3 px-4 py-2.5 hover:bg-paper">
              <span lang="ja" className="w-36 shrink-0 text-lg">{g.pattern}</span>
              <span className="truncate text-sm">{g.meaning}</span>
            </Link>
          </li>
        ))}
      </ul>
      <QuizPanel modes={[{ id: "tr", label: "Choose the translation", build: () => grammarQuiz(data!) }]} />
    </div>
  );
}

function Inner() {
  const id = useSearchParams().get("id");
  const [level, setLevel] = useState<JlptLevel>("N5");
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Grammar</h1>
      {id && (<><Link href="/grammar/" className="text-sm underline">← Back to list</Link><Detail id={id} /></>)}
      <LevelTabs value={level} onChange={setLevel} />
      <List level={level} />
    </div>
  );
}

export default function GrammarPage() {
  return <Suspense fallback={<Loading />}><Inner /></Suspense>;
}
