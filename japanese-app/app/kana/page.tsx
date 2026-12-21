"use client";

import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Tabs } from "@/components/features/level-tabs";
import { AddToStudy } from "@/components/features/add-to-study";
import { AudioButton } from "@/components/features/audio-button";
import { DrawPad } from "@/components/features/draw-pad";
import { MatchingGame } from "@/components/features/matching-game";
import { QuizPanel } from "@/components/features/quiz-panel";
import { speak } from "@/lib/audio/audio-service";
import { HIRAGANA, KATAKANA, KANA_GROUPS, LONG_VOWEL_NOTE, kanaContentId } from "@/lib/japanese-data/kana";
import { kanaQuiz } from "@/lib/study/quizzes";

const SCRIPTS = ["Hiragana", "Katakana"] as const;
const GROUP_LABEL = { basic: "Basic (46)", dakuten: "Dakuten (゛)", handakuten: "Handakuten (゜)", yoon: "Yōon (combinations)" };

export default function KanaPage() {
  const [script, setScript] = useState<(typeof SCRIPTS)[number]>("Hiragana");
  const entries = script === "Hiragana" ? HIRAGANA : KATAKANA;
  const [selected, setSelected] = useState(entries[0]);
  const pool = useMemo(() => entries.map((k) => ({ left: k.char, right: k.romaji })), [entries]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Kana</h1>
      <Tabs
        options={SCRIPTS}
        value={script}
        label="Script"
        onChange={(s) => { setScript(s); setSelected((s === "Hiragana" ? HIRAGANA : KATAKANA)[0]); }}
      />

      <Card className="flex flex-wrap items-center gap-6">
        <div className="text-center">
          <div lang="ja" className="text-7xl">{selected.char}</div>
          <div className="mt-1 text-lg">{selected.romaji}</div>
          <AudioButton text={selected.char} />
        </div>
        <div className="space-y-2">
          <p className="text-sm text-muted">Writing practice: trace the guide, then compare with a reference.</p>
          <DrawPad guide={selected.char} size={220} />
        </div>
      </Card>

      {KANA_GROUPS.map((g) => (
        <section key={g} className="space-y-2">
          <h2 className="font-semibold">{GROUP_LABEL[g]}</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(4.25rem,1fr))] gap-2">
            {entries.filter((k) => k.group === g).map((k) => (
              <button
                key={k.char}
                onClick={() => { setSelected(k); void speak(k.char); }}
                aria-label={`${k.char} ${k.romaji}`}
                className={`rounded-md border bg-surface py-2 text-center ${selected.char === k.char ? "border-accent" : "border-line"}`}
              >
                <div lang="ja" className="text-2xl">{k.char}</div>
                <div className="text-xs text-muted">{k.romaji}</div>
              </button>
            ))}
          </div>
        </section>
      ))}
      {script === "Katakana" && <p className="text-sm text-muted">{LONG_VOWEL_NOTE}</p>}
      {script === "Hiragana" && <p className="text-sm text-muted">{LONG_VOWEL_NOTE}</p>}

      <Card className="space-y-2">
        <h2 className="font-semibold">Flashcards</h2>
        <p className="text-sm text-muted">Add all {script.toLowerCase()} to your spaced-repetition reviews.</p>
        <AddToStudy type="kana" ids={entries.map(kanaContentId)} label={`Add all ${script.toLowerCase()}`} />
      </Card>

      <QuizPanel
        modes={[
          { id: "cr", label: "Character → romaji", build: () => kanaQuiz(entries, "char-romaji") },
          { id: "rc", label: "Romaji → character", build: () => kanaQuiz(entries, "romaji-char") },
          { id: "au", label: "Listening", build: () => kanaQuiz(entries, "audio") },
        ]}
      />
      <MatchingGame pool={pool} />
    </div>
  );
}
