export type FlashcardReviewState = 'unseen' | 'known' | 'review';

export interface StoredFlashcard {
  id: string;
  front: string;
  back: string;
  topic: string;
  state: FlashcardReviewState;
  /** simple spaced-repetition style: reviews get a bigger "due" gap each time marked known */
  reviewCount: number;
  lastReviewedAt: string | null;
  nextDueAt: string | null;
}

export interface StoredFlashcardSet {
  id: string;
  documentId: string;
  documentTitle: string;
  topic: string | null;
  createdAt: string;
  cards: StoredFlashcard[];
}
