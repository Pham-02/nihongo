import type { Card } from "ts-fsrs";

export type ContentType = "kana" | "vocab" | "kanji" | "grammar";

/** Card templates decide what the front/back of a flashcard show. */
export type CardTemplate =
  | "kana-recognition"
  | "jp-to-en"
  | "en-to-jp"
  | "jp-to-reading"
  | "audio-to-word"
  | "kanji-meaning"
  | "kanji-reading"
  | "grammar-meaning";

/**
 * A flashcard = ts-fsrs scheduling state + a pointer to static content.
 * Content is referenced by stable id (e.g. "vocab:n5:1234", "kanji:日").
 */
export interface FlashcardRecord extends Card {
  id: string;
  contentType: ContentType;
  contentId: string;
  template: CardTemplate;
  deckId: string | null;
  createdAt: Date;
}

export interface CardReviewRecord {
  id?: number;
  cardId: string;
  reviewedAt: Date;
  rating: number; // ts-fsrs Rating: 1 Again, 2 Hard, 3 Good, 4 Easy
  stateBefore: number; // ts-fsrs State
  stateAfter: number;
  scheduledDays: number;
  durationMs: number;
}

export interface StudySessionRecord {
  id?: number;
  startedAt: Date;
  endedAt: Date | null;
  type: "review" | "lesson" | "quiz" | "reading" | "listening";
  itemsStudied: number;
}

export interface UserProgressRecord {
  id: string; // same id format as content ids
  contentType: ContentType;
  level: string; // "n5".."n1" or "kana"
  status: "new" | "learning" | "known";
  updatedAt: Date;
}

export interface CustomDeckRecord {
  id: string;
  name: string;
  description: string;
  createdAt: Date;
}

export interface BookmarkRecord {
  contentId: string;
  createdAt: Date;
}

export interface SettingRecord {
  key: string;
  value: unknown;
}

export interface AudioMetaRecord {
  id: string;
  textHash: string; // hash of text + voice + settings, to avoid duplicates
  source: "tatoeba" | "voicevox" | "forvo" | "other";
  voice: string | null;
  license: string;
  path: string; // under public/audio
  createdAt: Date;
}

export interface MetaRecord {
  key: string;
  value: unknown;
}

export interface AudioBlobRecord {
  id: string; // same as AudioMetaRecord.id
  blob: Blob;
  createdAt: Date;
}
