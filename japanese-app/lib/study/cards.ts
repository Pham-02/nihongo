import type { AppDB } from "@/lib/indexeddb/db";
import { newFlashcard } from "@/lib/fsrs/card-factory";
import { addCards } from "@/lib/indexeddb/repositories/flashcards";
import { getSettings } from "@/lib/indexeddb/repositories/settings";
import type { CardTemplate, ContentType } from "@/types/progress";

export function templatesFor(type: ContentType, vocabTemplates: CardTemplate[]): CardTemplate[] {
  switch (type) {
    case "kana":
      return ["kana-recognition"];
    case "vocab":
      return vocabTemplates.length ? vocabTemplates : ["jp-to-en"];
    case "kanji":
      return ["kanji-meaning", "kanji-reading"];
    case "grammar":
      return ["grammar-meaning"];
  }
}

/** Create flashcards for content items (skipping ones already in study). */
export async function addToStudy(
  db: AppDB,
  type: ContentType,
  contentIds: string[],
  deckId: string | null = null,
) {
  const settings = await getSettings(db);
  const templates = templatesFor(type, settings.vocabTemplates);
  const now = new Date();
  const cards = contentIds.flatMap((id) =>
    templates.map((t) => newFlashcard(type, id, t, { deckId, now })),
  );
  return addCards(db, cards);
}
