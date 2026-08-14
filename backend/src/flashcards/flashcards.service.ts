import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { v4 as uuid } from 'uuid';
import { JsonStore } from '../common/utils/json-store';
import { ChunkStore } from '../documents/chunk.store';
import { DocumentsService } from '../documents/documents.service';
import { GeminiService } from '../ai/gemini.service';
import { SearchService } from '../search/search.service';
import { GenerateFlashcardsDto } from './dto/generate-flashcards.dto';
import { StoredFlashcardSet } from './flashcard.types';

const MAX_CHUNKS_FOR_FLASHCARDS = 16;

/**
 * Lightweight spaced-repetition schedule with no external infra:
 * marking a card "known" pushes its next-due date out further each time
 * (1 day -> 3 days -> 7 days -> 14 days, capped), while "review" resets it
 * to be due again tomorrow. This is a simplified Leitner-style system, not
 * a full SM-2 implementation, but demonstrates the same core idea: cards
 * you know well are shown less often.
 */
const KNOWN_INTERVALS_DAYS = [1, 3, 7, 14, 30];

@Injectable()
export class FlashcardsService {
  private sets = new JsonStore<StoredFlashcardSet>('flashcard_sets.json');

  constructor(
    private readonly chunkStore: ChunkStore,
    private readonly documents: DocumentsService,
    private readonly gemini: GeminiService,
    private readonly search: SearchService,
    private readonly events: EventEmitter2,
  ) {}

  async generate(documentId: string, dto: GenerateFlashcardsDto): Promise<StoredFlashcardSet> {
    const doc = this.documents.findOneOrThrow(documentId);
    const chunks = dto.topic
      ? this.search.search(dto.topic, [documentId], MAX_CHUNKS_FOR_FLASHCARDS)
      : this.chunkStore.getForDocument(documentId).slice(0, MAX_CHUNKS_FOR_FLASHCARDS);

    if (chunks.length === 0) {
      throw new BadRequestException('This document has no processed content to generate flashcards from yet.');
    }

    const result = await this.gemini.generateFlashcards({ chunks, count: dto.count, topic: dto.topic });

    const set: StoredFlashcardSet = {
      id: uuid(),
      documentId,
      documentTitle: doc.title,
      topic: dto.topic ?? null,
      createdAt: new Date().toISOString(),
      cards: result.cards.map((c) => ({
        id: uuid(),
        front: c.front,
        back: c.back,
        topic: c.topic,
        state: 'unseen' as const,
        reviewCount: 0,
        lastReviewedAt: null,
        nextDueAt: null,
      })),
    };
    this.sets.set(set.id, set);
    this.events.emit('flashcards.generated', { documentId, setId: set.id, cardCount: set.cards.length });
    return set;
  }

  findAll(): StoredFlashcardSet[] {
    return this.sets.getAll().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }

  findOneOrThrow(id: string): StoredFlashcardSet {
    const set = this.sets.get(id);
    if (!set) throw new NotFoundException('Flashcard set not found.');
    return set;
  }

  review(setId: string, cardId: string, result: 'known' | 'review'): StoredFlashcardSet {
    const set = this.findOneOrThrow(setId);
    const card = set.cards.find((c) => c.id === cardId);
    if (!card) throw new NotFoundException('Flashcard not found.');

    const now = new Date();
    if (result === 'known') {
      const step = Math.min(card.reviewCount, KNOWN_INTERVALS_DAYS.length - 1);
      const days = KNOWN_INTERVALS_DAYS[step];
      card.state = 'known';
      card.reviewCount += 1;
      card.lastReviewedAt = now.toISOString();
      card.nextDueAt = new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString();
    } else {
      card.state = 'review';
      card.reviewCount = 0;
      card.lastReviewedAt = now.toISOString();
      card.nextDueAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
    }

    this.sets.set(setId, set);
    return set;
  }
}
