"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AudioButton } from "./audio-button";
import { speak } from "@/lib/audio/audio-service";
import { getDb } from "@/lib/indexeddb/db";
import { logActivity } from "@/lib/study/sessions";
import type { QuizQuestion } from "@/lib/study/quizzes";
import { cn } from "@/lib/utils";

export interface QuizMode {
  id: string;
  label: string;
  build: () => QuizQuestion[];
}

/** Pick a quiz mode, run it, show the score. Finished quizzes count as study activity. */
export function QuizPanel({ modes, empty = "Not enough items to build a quiz." }: { modes: QuizMode[]; empty?: string }) {
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  const [run, setRun] = useState(0);
  const [lastMode, setLastMode] = useState<QuizMode | null>(null);

  if (!questions) {
    return (
      <Card className="space-y-3">
        <h2 className="font-semibold">Quiz</h2>
        <div className="flex flex-wrap gap-2">
          {modes.map((m) => (
            <Button
              key={m.id}
              variant="outline"
              onClick={() => {
                setLastMode(m);
                setQuestions(m.build());
                setRun((r) => r + 1);
              }}
            >
              {m.label}
            </Button>
          ))}
        </div>
      </Card>
    );
  }
  if (!questions.length) {
    return (
      <Card className="space-y-3">
        <p>{empty}</p>
        <Button variant="outline" onClick={() => setQuestions(null)}>Back</Button>
      </Card>
    );
  }
  return (
    <QuizRunner
      key={run}
      questions={questions}
      onExit={() => setQuestions(null)}
      onRestart={() => {
        setQuestions(lastMode!.build());
        setRun((r) => r + 1);
      }}
    />
  );
}

function QuizRunner({ questions, onExit, onRestart }: { questions: QuizQuestion[]; onExit: () => void; onRestart: () => void }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const started = useRef(new Date());
  const logged = useRef(false);
  const q = questions[i];
  const done = i >= questions.length;

  useEffect(() => {
    if (!done && q.audio) void speak(q.audio);
  }, [i, done, q]);

  useEffect(() => {
    if (done && !logged.current) {
      logged.current = true;
      void logActivity(getDb(), "quiz", started.current, questions.length);
    }
  }, [done, questions.length]);

  if (done) {
    return (
      <Card className="space-y-3">
        <h2 className="font-semibold">Result</h2>
        <p className="text-3xl font-semibold">{score} / {questions.length}</p>
        <div className="flex gap-2">
          <Button onClick={onRestart}>Again</Button>
          <Button variant="outline" onClick={onExit}>Done</Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between text-sm text-muted">
        <span>Question {i + 1} of {questions.length}</span>
        <button className="underline" onClick={onExit}>Quit</button>
      </div>
      <div className="text-center">
        <div lang="ja" className={cn(q.large ? "text-5xl" : "text-2xl", "font-medium")}>{q.prompt}</div>
        {q.promptSub && <p className="mt-1 text-sm text-muted">{q.promptSub}</p>}
        {q.audio && <AudioButton text={q.audio} label="Play again" />}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {q.choices.map((c, idx) => {
          const state = picked === null ? "" : idx === q.answer ? "border-accent bg-accent/15" : idx === picked ? "border-warn bg-warn/10" : "opacity-60";
          return (
            <button
              key={idx}
              disabled={picked !== null}
              onClick={() => {
                setPicked(idx);
                if (idx === q.answer) setScore((s) => s + 1);
              }}
              className={cn("min-h-12 rounded-md border border-line bg-surface px-3 py-2 text-left", state)}
              lang={/[぀-ヿ一-鿿]/.test(c) ? "ja" : undefined}
            >
              {c}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className="space-y-2">
          <p role="status" className="text-sm">
            {picked === q.answer ? "Correct." : "Not quite."} {q.explanation}
          </p>
          <Button onClick={() => { setPicked(null); setI(i + 1); }}>
            {i + 1 === questions.length ? "Finish" : "Next"}
          </Button>
        </div>
      )}
    </Card>
  );
}
