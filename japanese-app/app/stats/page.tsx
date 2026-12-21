"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { State } from "ts-fsrs";
import { Card } from "@/components/ui/card";
import { LoadError, Loading } from "@/components/features/list-states";
import { useData } from "@/hooks/use-data";
import { useSummary } from "@/hooks/use-summary";
import { loadIndex } from "@/lib/japanese-data/loaders";
import { MATURE_STABILITY_DAYS } from "@/lib/study/stats";
import { LEVELS, type JlptLevel } from "@/types/content";

const axis = { stroke: "var(--color-muted)", fontSize: 12 };

function Chart({ title, children }: { title: string; children: React.ReactElement }) {
  return (
    <Card className="space-y-2">
      <h2 className="font-semibold">{title}</h2>
      <div className="h-52"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div>
    </Card>
  );
}

export default function StatsPage() {
  const s = useSummary();
  const index = useData(loadIndex);
  if (!s || index.loading) return <Loading what="statistics" />;
  if (index.error) return <LoadError message={index.error} />;
  const idx = index.data!;

  const daily = s.daily.map((d) => ({ ...d, label: d.day.slice(5) }));

  // JLPT progress: graduated items per level out of all items at that level
  const levelOf = (type: string, key: string): JlptLevel | null =>
    (type === "vocab" ? idx.vocab.get(key)?.level : type === "kanji" ? idx.kanji.get(key)?.level : type === "grammar" ? idx.grammar.get(key)?.level : null) ?? null;
  const totals: Record<string, number> = {};
  const learnedByLevel: Record<string, Set<string>> = {};
  idx.vocab.forEach((v) => (totals[v.level] = (totals[v.level] ?? 0) + 1));
  idx.kanji.forEach((k) => (totals[k.level] = (totals[k.level] ?? 0) + 1));
  idx.grammar.forEach((g) => (totals[g.level] = (totals[g.level] ?? 0) + 1));
  for (const c of s.cards) {
    if (c.state !== State.Review) continue;
    const lv = levelOf(c.contentType, c.contentId.slice(c.contentId.indexOf(":") + 1));
    if (lv) (learnedByLevel[lv] ??= new Set()).add(c.contentId);
  }
  const jlpt = LEVELS.map((l) => ({ level: l, learned: learnedByLevel[l]?.size ?? 0, total: totals[l] ?? 0 }));

  const hardest = s.hardest.map((c) => {
    const key = c.contentId.slice(c.contentId.indexOf(":") + 1);
    const v = idx.vocab.get(key), k = idx.kanji.get(key), g = idx.grammar.get(key);
    return { id: c.id, label: v?.word ?? k?.character ?? g?.pattern ?? key, kind: c.contentType, difficulty: c.difficulty, lapses: c.lapses };
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Statistics</h1>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card><div className="text-3xl font-semibold">{s.streak}</div><div className="text-sm text-muted">Day streak</div></Card>
        <Card><div className="text-3xl font-semibold">{s.retention30 === null ? "–" : `${s.retention30}%`}</div><div className="text-sm text-muted">Retention (30 days)</div></Card>
        <Card><div className="text-3xl font-semibold">{s.mature}</div><div className="text-sm text-muted">Mature cards ({MATURE_STABILITY_DAYS}+ day memory)</div></Card>
        <Card><div className="text-3xl font-semibold">{s.minutesToday}</div><div className="text-sm text-muted">Minutes today</div></Card>
      </div>

      <Chart title="Reviews per day (30 days)">
        <BarChart data={daily}><CartesianGrid stroke="var(--color-line)" vertical={false} /><XAxis dataKey="label" {...axis} interval={4} /><YAxis {...axis} allowDecimals={false} width={30} /><Tooltip /><Bar dataKey="reviews" fill="var(--color-accent)" /></BarChart>
      </Chart>
      <Chart title="Study time, minutes per day">
        <BarChart data={daily}><CartesianGrid stroke="var(--color-line)" vertical={false} /><XAxis dataKey="label" {...axis} interval={4} /><YAxis {...axis} width={30} /><Tooltip /><Bar dataKey="minutes" fill="var(--color-accent)" /></BarChart>
      </Chart>
      <Chart title="Review accuracy per day (%)">
        <LineChart data={daily}><CartesianGrid stroke="var(--color-line)" vertical={false} /><XAxis dataKey="label" {...axis} interval={4} /><YAxis {...axis} domain={[0, 100]} width={30} /><Tooltip /><Line dataKey="retention" stroke="var(--color-accent)" connectNulls dot={false} /></LineChart>
      </Chart>

      <Card className="space-y-3">
        <h2 className="font-semibold">JLPT progress (words, kanji and grammar learned)</h2>
        {jlpt.map((j) => (
          <div key={j.level}>
            <div className="flex justify-between text-sm"><span>{j.level}</span><span className="text-muted">{j.learned} / {j.total}</span></div>
            <div className="h-2 overflow-hidden rounded-full bg-line"><div className="h-full bg-accent" style={{ width: `${j.total ? (j.learned / j.total) * 100 : 0}%` }} /></div>
          </div>
        ))}
      </Card>

      <Card className="space-y-2">
        <h2 className="font-semibold">Most difficult items</h2>
        {hardest.length === 0 ? <p className="text-sm text-muted">Review some cards to see which ones give you trouble.</p> : (
          <ul className="divide-y divide-line">
            {hardest.map((h) => (
              <li key={h.id} className="flex items-baseline justify-between py-1.5">
                <span lang="ja" className="text-lg">{h.label}</span>
                <span className="text-sm text-muted">{h.kind} · difficulty {h.difficulty.toFixed(1)} · {h.lapses} lapse{h.lapses === 1 ? "" : "s"}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
