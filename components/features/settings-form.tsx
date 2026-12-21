"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { AudioButton } from "./audio-button";
import { useSettings } from "@/hooks/use-settings";
import { getDb } from "@/lib/indexeddb/db";
import { setSetting, type AppSettings } from "@/lib/indexeddb/repositories/settings";
import type { CardTemplate } from "@/types/progress";

const VOCAB_TEMPLATES: { id: CardTemplate; label: string }[] = [
  { id: "jp-to-en", label: "Japanese → English" },
  { id: "en-to-jp", label: "English → Japanese" },
  { id: "jp-to-reading", label: "Japanese → reading" },
  { id: "audio-to-word", label: "Audio → word" },
];

function NumberField({ label, k, min, max, step = 1 }: { label: string; k: "dailyNewCards" | "dailyReviewLimit" | "dailyGoal" | "ttsRate" | "voicevoxSpeaker"; min: number; max: number; step?: number }) {
  const s = useSettings();
  const [v, setV] = useState(String(s[k]));
  useEffect(() => setV(String(s[k])), [s, k]);
  return (
    <label className="flex items-center justify-between gap-3 text-sm">
      {label}
      <input type="number" min={min} max={max} step={step} value={v}
        onChange={(e) => {
          setV(e.target.value);
          const n = Number(e.target.value);
          if (e.target.value !== "" && n >= min && n <= max) void setSetting(getDb(), k, n as AppSettings[typeof k]);
        }}
        className="min-h-10 w-24 rounded-md border border-line bg-surface px-2" />
    </label>
  );
}

export function SettingsForm() {
  const s = useSettings();
  const [url, setUrl] = useState(s.voicevoxUrl);
  useEffect(() => setUrl(s.voicevoxUrl), [s.voicevoxUrl]);

  return (
    <div className="space-y-6">
      <Card className="space-y-3">
        <h2 className="font-semibold">Study</h2>
        <NumberField label="New cards per day" k="dailyNewCards" min={0} max={200} />
        <NumberField label="Maximum reviews per day" k="dailyReviewLimit" min={10} max={2000} />
        <NumberField label="Daily goal (reviews)" k="dailyGoal" min={1} max={1000} />
        <label className="flex items-center justify-between gap-3 text-sm">
          Target retention
          <select value={s.requestRetention} onChange={(e) => setSetting(getDb(), "requestRetention", Number(e.target.value))}
            className="min-h-10 rounded-md border border-line bg-surface px-2">
            {[0.8, 0.85, 0.9, 0.95].map((r) => <option key={r} value={r}>{Math.round(r * 100)}%</option>)}
          </select>
        </label>
        <fieldset className="space-y-1">
          <legend className="text-sm">Card types created for each vocabulary word</legend>
          {VOCAB_TEMPLATES.map((t) => (
            <label key={t.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={s.vocabTemplates.includes(t.id)}
                onChange={(e) => {
                  const next = e.target.checked ? [...s.vocabTemplates, t.id] : s.vocabTemplates.filter((x) => x !== t.id);
                  if (next.length) void setSetting(getDb(), "vocabTemplates", next);
                }} />
              {t.label}
            </label>
          ))}
          <p className="text-xs text-muted">Applies to words you add from now on.</p>
        </fieldset>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold">Audio</h2>
        <p className="text-sm text-muted">
          By default the app uses your device&apos;s Japanese text-to-speech voice. Optionally connect a VOICEVOX engine running on this
          computer for more natural speech; generated audio is saved for reuse.
        </p>
        <NumberField label="Speech speed" k="ttsRate" min={0.5} max={1.5} step={0.1} />
        <label className="flex flex-col gap-1 text-sm">
          VOICEVOX engine address (leave empty to turn off)
          <input value={url} placeholder="http://127.0.0.1:50021"
            onChange={(e) => { setUrl(e.target.value); void setSetting(getDb(), "voicevoxUrl", e.target.value.trim()); }}
            className="min-h-10 rounded-md border border-line bg-surface px-2" />
        </label>
        <NumberField label="VOICEVOX speaker id" k="voicevoxSpeaker" min={0} max={200} />
        <div className="flex items-center gap-2 text-sm">Test voice <AudioButton text="こんにちは、日本語を勉強しましょう。" label="Test voice" /></div>
        <p className="text-xs text-muted">
          VOICEVOX only works when the engine is running on the same device and allows this site (start it with CORS enabled). Forvo recordings are not
          included because they require an authorized API key.
        </p>
      </Card>
    </div>
  );
}
