import Dexie, { type EntityTable } from "dexie";
import type {
  AudioBlobRecord,
  AudioMetaRecord,
  BookmarkRecord,
  CardReviewRecord,
  CustomDeckRecord,
  FlashcardRecord,
  MetaRecord,
  SettingRecord,
  StudySessionRecord,
  UserProgressRecord,
} from "@/types/progress";

/** Bump when the Dexie schema changes, and add a new db.version(n) block. */
export const SCHEMA_VERSION = 2;
export const DB_NAME = "nihongo-local";

export class AppDB extends Dexie {
  flashcards!: EntityTable<FlashcardRecord, "id">;
  cardReviews!: EntityTable<CardReviewRecord, "id">;
  studySessions!: EntityTable<StudySessionRecord, "id">;
  userProgress!: EntityTable<UserProgressRecord, "id">;
  userSettings!: EntityTable<SettingRecord, "key">;
  customDecks!: EntityTable<CustomDeckRecord, "id">;
  bookmarkedWords!: EntityTable<BookmarkRecord, "contentId">;
  bookmarkedKanji!: EntityTable<BookmarkRecord, "contentId">;
  bookmarkedGrammar!: EntityTable<BookmarkRecord, "contentId">;
  audioMeta!: EntityTable<AudioMetaRecord, "id">;
  meta!: EntityTable<MetaRecord, "key">;
  audioBlobs!: EntityTable<AudioBlobRecord, "id">;

  constructor(name: string = DB_NAME) {
    super(name);
    this.version(1).stores({
      flashcards: "id, contentType, contentId, deckId, state, due, [state+due]",
      cardReviews: "++id, cardId, reviewedAt, rating, [cardId+reviewedAt]",
      studySessions: "++id, startedAt, type",
      userProgress: "id, contentType, level",
      userSettings: "key",
      customDecks: "id, name",
      bookmarkedWords: "contentId",
      bookmarkedKanji: "contentId",
      bookmarkedGrammar: "contentId",
      audioMeta: "id, textHash, source",
      meta: "key",
    });
    // v2: cache for generated (VOICEVOX) audio. Not part of backups; it can be regenerated.
    this.version(2).stores({ audioBlobs: "id" });
  }
}

/** Names of every table, used by backup/restore. */
export const TABLE_NAMES = [
  "flashcards",
  "cardReviews",
  "studySessions",
  "userProgress",
  "userSettings",
  "customDecks",
  "bookmarkedWords",
  "bookmarkedKanji",
  "bookmarkedGrammar",
  "audioMeta",
] as const;
export type TableName = (typeof TABLE_NAMES)[number];

let instance: AppDB | null = null;

/** Lazily create the shared database (browser only). */
export function getDb(): AppDB {
  if (!instance) instance = new AppDB();
  return instance;
}
