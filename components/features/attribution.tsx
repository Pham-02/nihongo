"use client";

import { Card } from "@/components/ui/card";
import { LoadError, Loading } from "./list-states";
import { useData } from "@/hooks/use-data";
import { loadManifest } from "@/lib/japanese-data/loaders";

export function Attribution() {
  const { data, error, loading } = useData(loadManifest);
  return (
    <Card className="space-y-2">
      <h2 className="font-semibold">Data sources and licenses</h2>
      {loading && <Loading />}
      {error && <LoadError message={error} />}
      {data && (
        <>
          <p className="text-xs text-muted">
            Dataset import: {data.generatedAt ? new Date(data.generatedAt).toLocaleDateString() : "not yet imported"}. Contains data from
            OpenJLPT (CC BY-SA 4.0), which uses JMdict and KANJIDIC2 (EDRDG), Jonathan Waller&apos;s JLPT lists and Tatoeba; stroke order from
            KanjiVG (CC BY-SA 3.0).
          </p>
          <ul className="divide-y divide-line text-sm">
            {data.datasets.map((d) => (
              <li key={d.file} className="flex justify-between gap-3 py-1">
                <span>{d.file}</span><span className="text-right text-muted">{d.entries} entries · {d.license}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
