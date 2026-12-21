"use client";

import { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { AudioButton } from "@/components/features/audio-button";
import { LoadError, Loading } from "@/components/features/list-states";
import { useData } from "@/hooks/use-data";
import { loadAllVocab, loadDictionary, loadPos } from "@/lib/japanese-data/loaders";
import { searchDictionary } from "@/lib/japanese-data/search";

export default function DictionaryPage() {
  const dict = useData(loadDictionary);
  const vocab = useData(loadAllVocab);
  const pos = useData(loadPos);
  const [q, setQ] = useState("");
  const deferred = useDeferredValue(q);

  const levelById = useMemo(() => new Map((vocab.data ?? []).filter((v) => v.jmdict_id).map((v) => [v.jmdict_id!, v])), [vocab.data]);
  const hits = useMemo(() => (dict.data ? searchDictionary(dict.data, deferred) : []), [dict.data, deferred]);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Dictionary</h1>
      <input value={q} onChange={(e) => setQ(e.target.value)} autoFocus aria-label="Search the dictionary"
        placeholder="Search kanji, kana, romaji or English"
        className="min-h-12 w-full rounded-md border border-line bg-surface px-3 text-lg" />
      {dict.loading && <Loading what="dictionary (first time only)" />}
      {dict.error && <LoadError message={dict.error} />}
      {dict.data && deferred && !hits.length && <p className="text-sm text-muted">No matches. The dictionary covers common words.</p>}
      <div className="space-y-3">
        {hits.map(({ entry }) => {
          const jl = levelById.get(entry.i);
          const first = entry.k[0] ?? entry.r[0];
          return (
            <Card key={entry.i} className="space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <span lang="ja" className="text-2xl">{first}</span>{" "}
                  {entry.k.length > 0 && <span lang="ja" className="text-muted">{entry.r.join("、 ")}</span>}
                  {entry.k.length > 1 && <span lang="ja" className="ml-2 text-sm text-muted">also {entry.k.slice(1).join("、 ")}</span>}
                </div>
                <div className="flex items-center gap-1">
                  {jl && <Link href={`/vocabulary/?id=${jl.id}`} className="rounded border border-line px-2 text-sm underline">JLPT {jl.level}</Link>}
                  <AudioButton text={entry.r[0]} />
                </div>
              </div>
              <ol className="list-inside list-decimal space-y-0.5 text-sm">
                {entry.s.slice(0, 6).map((s, i) => (
                  <li key={i}>
                    {s.g.join("; ")}
                    <span className="ml-2 text-xs text-muted">{s.p.map((p) => pos.data?.[p] ?? p).join(", ")}</span>
                  </li>
                ))}
              </ol>
              {jl?.examples?.[0] && (
                <p className="border-t border-line pt-2 text-sm"><span lang="ja">{jl.examples[0].ja}</span><br /><span className="text-muted">{jl.examples[0].en}</span></p>
              )}
            </Card>
          );
        })}
      </div>
      <p className="text-xs text-muted">Dictionary data: JMdict (EDRDG, CC BY-SA 4.0), common words. JLPT levels and examples: OpenJLPT.</p>
    </div>
  );
}
