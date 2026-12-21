import { readFileSync } from "node:fs";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

let search = new URLSearchParams();
vi.mock("next/navigation", () => ({ useSearchParams: () => search, usePathname: () => "/" }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a>,
}));
vi.mock("@/lib/audio/audio-service", () => ({ speak: vi.fn(async () => true), stopAudio: vi.fn() }));

import { getDb } from "@/lib/indexeddb/db";
import { addToStudy } from "@/lib/study/cards";
import { ReviewSession } from "@/components/features/review-session";
import { QuizPanel } from "@/components/features/quiz-panel";
import DictionaryPage from "@/app/dictionary/page";
import KanjiPage from "@/app/kanji/page";
import VocabularyPage from "@/app/vocabulary/page";
import GrammarPage from "@/app/grammar/page";
import KanaPage from "@/app/kana/page";
import ReadingPage from "@/app/reading/page";
import DashboardPage from "@/app/page";
import StatsPage from "@/app/stats/page";
import ReviewPage from "@/app/review/page";
import SettingsPage from "@/app/settings/page";

beforeAll(() => {
  // serve the real shipped datasets to the loaders
  vi.stubGlobal("fetch", async (url: string) => {
    const file = String(url).split("/data/")[1];
    try {
      const text = readFileSync(`public/data/${file}`, "utf8");
      return new Response(text, { status: 200 });
    } catch {
      return new Response("", { status: 404 });
    }
  });
  Element.prototype.scrollIntoView = () => {};
});
afterEach(() => { cleanup(); search = new URLSearchParams(); });

describe("quiz panel", () => {
  it("runs a quiz and shows the score", async () => {
    const build = () => [
      { id: "1", prompt: "あ", choices: ["a", "i"], answer: 0 },
      { id: "2", prompt: "い", choices: ["a", "i"], answer: 1 },
    ];
    render(<QuizPanel modes={[{ id: "m", label: "Start it", build }]} />);
    fireEvent.click(screen.getByText("Start it"));
    fireEvent.click(screen.getByText("a"));
    fireEvent.click(screen.getByText("Next"));
    fireEvent.click(screen.getAllByText("a")[0]); // wrong on purpose
    fireEvent.click(screen.getByText("Finish"));
    expect(await screen.findByText("1 / 2")).toBeInTheDocument();
    await waitFor(async () => expect(await getDb().studySessions.where("type").equals("quiz").count()).toBe(1));
  });
});

describe("review session with real data", () => {
  it("shows every card type, accepts ratings and saves the review", async () => {
    const db = getDb();
    await addToStudy(db, "kana", ["kana:あ"]);
    await addToStudy(db, "kanji", ["kanji:日"]);
    await addToStudy(db, "grammar", ["grammar:wa"]);
    const vocab = JSON.parse(readFileSync("public/data/vocab-n5.json", "utf8"))[0];
    await addToStudy(db, "vocab", [`vocab:${vocab.id}`]);
    const total = await db.flashcards.count();
    expect(total).toBe(5); // kana 1 + kanji 2 + grammar 1 + vocab 1

    render(<ReviewSession options={{}} onExit={() => {}} />);
    for (let i = 0; i < total; i++) {
      fireEvent.click(await screen.findByText(/Show answer/));
      fireEvent.click(await screen.findByText("Good"));
    }
    expect(await screen.findByText("Session complete")).toBeInTheDocument();
    expect(await db.cardReviews.count()).toBe(total);
    expect((await db.studySessions.where("type").equals("review").toArray())[0].itemsStudied).toBe(total);
  });
});

describe("pages render real data without crashing", () => {
  it("dictionary finds words by romaji and English", async () => {
    render(<DictionaryPage />);
    const input = screen.getByLabelText("Search the dictionary");
    await waitFor(() => expect(screen.queryByText(/Loading dictionary/)).not.toBeInTheDocument(), { timeout: 15000 });
    fireEvent.change(input, { target: { value: "neko" } });
    expect(await screen.findByText("猫")).toBeInTheDocument();
    fireEvent.change(input, { target: { value: "cat" } });
    expect(await screen.findByText("猫")).toBeInTheDocument();
  }, 30000);

  it("kanji detail shows readings, stroke order and compounds", async () => {
    search = new URLSearchParams("c=日");
    render(<KanjiPage />);
    expect(await screen.findByText(/Strokes/)).toBeInTheDocument();
    expect(await screen.findByLabelText(/Stroke order of 日, 4 strokes/)).toBeInTheDocument();
    expect(await screen.findByText("ニチ")).toBeInTheDocument();
  });

  it("vocabulary list and detail", async () => {
    render(<VocabularyPage />);
    expect(await screen.findByText("会う")).toBeInTheDocument();
    cleanup();
    const first = JSON.parse(readFileSync("public/data/vocab-n5.json", "utf8"))[0];
    search = new URLSearchParams(`id=${first.id}`);
    render(<VocabularyPage />);
    expect(await screen.findByText("Examples")).toBeInTheDocument();
  });

  it("vocabulary detail works for words without part-of-speech data", async () => {
    const all = ["n5", "n4", "n3", "n2", "n1"].flatMap((l) => JSON.parse(readFileSync(`public/data/vocab-${l}.json`, "utf8")));
    const noPos = all.find((e: { pos?: string[] }) => !e.pos);
    search = new URLSearchParams(`id=${noPos.id}`);
    render(<VocabularyPage />);
    expect(await screen.findByText(noPos.word)).toBeInTheDocument();
  });

  it("kanji detail works for kanji without compounds", async () => {
    const all = ["n5", "n4", "n3", "n2", "n1"].flatMap((l) => JSON.parse(readFileSync(`public/data/kanji-${l}.json`, "utf8")));
    const k = all.find((e: { words?: string[] }) => !e.words);
    search = new URLSearchParams(`c=${k.character}`);
    render(<KanjiPage />);
    expect(await screen.findByText(/Strokes/)).toBeInTheDocument();
  });

  it("grammar detail", async () => {
    search = new URLSearchParams("id=wa");
    render(<GrammarPage />);
    expect(await screen.findByText("Formation")).toBeInTheDocument();
  });

  it("kana, reading, dashboard, stats, review and settings pages", async () => {
    render(<KanaPage />);
    expect(screen.getAllByText("Hiragana").length).toBeGreaterThan(0);
    cleanup();
    render(<ReadingPage />);
    expect((await screen.findAllByText(/What does this sentence mean/)).length).toBeGreaterThan(0);
    cleanup();
    render(<DashboardPage />);
    expect(await screen.findByText("Today's goal")).toBeInTheDocument();
    cleanup();
    render(<StatsPage />);
    expect(await screen.findByText("JLPT progress (words, kanji and grammar learned)")).toBeInTheDocument();
    cleanup();
    render(<ReviewPage />);
    expect(await screen.findByText("Custom study")).toBeInTheDocument();
    cleanup();
    render(<SettingsPage />);
    expect(await screen.findByText("Data sources and licenses")).toBeInTheDocument();
    expect(await screen.findByText(/dictionary.json/)).toBeInTheDocument();
  }, 30000);
});
