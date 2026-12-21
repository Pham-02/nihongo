"use client";

import Link from "next/link";
import { AlertTriangle, Flame } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useDbStats } from "@/hooks/use-db-stats";
import { useSettings } from "@/hooks/use-settings";
import { useSummary } from "@/hooks/use-summary";

function Stat({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <Card>
      <div className="text-3xl font-semibold tabular-nums">{value}</div>
      <div className="mt-1 text-sm text-muted">{label}</div>
      {hint && <div className="text-xs text-muted">{hint}</div>}
    </Card>
  );
}

export default function DashboardPage() {
  const s = useSummary();
  const backup = useDbStats();
  const settings = useSettings();

  const goalPct = s ? Math.min(100, Math.round((s.reviewsToday / settings.dailyGoal) * 100)) : 0;
  const max = Math.max(1, ...(s?.upcoming.map((u) => u.count) ?? [1]));

  const next: { href: string; text: string }[] = [];
  if (s) {
    if (s.due > 0) next.push({ href: "/review/", text: `Review ${s.due} due card${s.due === 1 ? "" : "s"}` });
    if (s.totalCards === 0) next.push({ href: "/kana/", text: "Start with hiragana: add the kana to your study list" });
    else {
      if (s.learned.kana === 0) next.push({ href: "/kana/", text: "Learn the kana first" });
      if (s.learned.vocab < 50) next.push({ href: "/vocabulary/", text: "Add N5 vocabulary" });
      if (s.learned.kanji < 20) next.push({ href: "/kanji/", text: "Add N5 kanji" });
      if (s.learned.grammar < 10) next.push({ href: "/grammar/", text: "Study N5 grammar" });
    }
    next.push({ href: "/reading/", text: "Practice reading a short sentence set" });
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>

      {backup?.backupDue && (
        <Card className="flex items-start gap-3 border-warn">
          <AlertTriangle className="mt-0.5 shrink-0 text-warn" size={20} />
          <p className="text-sm">
            Your progress has no recent backup.{" "}
            <Link href="/settings/" className="font-medium underline">Back up now</Link>
          </p>
        </Card>
      )}

      <Card className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Today&apos;s goal</h2>
          <span className="flex items-center gap-1 text-sm"><Flame size={16} className="text-warn" /> {s?.streak ?? 0}-day streak</span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={goalPct} aria-valuemin={0} aria-valuemax={100} aria-label="Daily goal progress">
          <div className="h-full bg-accent" style={{ width: `${goalPct}%` }} />
        </div>
        <p className="text-sm text-muted">{s?.reviewsToday ?? 0} of {settings.dailyGoal} reviews · {s?.minutesToday ?? 0} min studied</p>
      </Card>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Cards due" value={s?.due ?? "–"} />
        <Stat label="Vocabulary learned" value={s?.learned.vocab ?? "–"} />
        <Stat label="Kanji learned" value={s?.learned.kanji ?? "–"} />
        <Stat label="Grammar completed" value={s?.learned.grammar ?? "–"} />
      </div>

      <Card className="space-y-3">
        <h2 className="font-semibold">Upcoming reviews (next 7 days)</h2>
        <div className="flex h-28 items-end gap-2" role="img" aria-label="Cards due per day for the next seven days">
          {s?.upcoming.map((u, i) => (
            <div key={u.day} className="flex flex-1 flex-col items-center justify-end gap-1">
              <span className="text-xs tabular-nums">{u.count}</span>
              <div className="w-full rounded-t bg-accent" style={{ height: `${(u.count / max) * 70 + 2}%` }} />
              <span className="text-xs text-muted">{i === 0 ? "Today" : new Date(u.day + "T12:00").toLocaleDateString(undefined, { weekday: "short" })}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card className="space-y-2">
        <h2 className="font-semibold">Recommended next</h2>
        <ul className="space-y-1.5">
          {next.slice(0, 4).map((n) => (
            <li key={n.text}><Link href={n.href} className="text-sm underline">{n.text}</Link></li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
