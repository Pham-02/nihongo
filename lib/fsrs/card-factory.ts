import { createEmptyCard } from "ts-fsrs";
import type {
  CardTemplate,
  ContentType,
  FlashcardRecord,
} from "@/types/progress";

/** Deterministic id: one card per (content item, template). */
export function makeCardId(contentId: string, template: CardTemplate): string {
  return `${contentId}#${template}`;
}

export function newFlashcard(
  contentType: ContentType,
  contentId: string,
  template: CardTemplate,
  opts: { deckId?: string | null; now?: Date } = {},
): FlashcardRecord {
  const now = opts.now ?? new Date();
  return {
    ...createEmptyCard(now),
    id: makeCardId(contentId, template),
    contentType,
    contentId,
    template,
    deckId: opts.deckId ?? null,
    createdAt: now,
  };
}
