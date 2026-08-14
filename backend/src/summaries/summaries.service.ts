import { Injectable } from '@nestjs/common';
import { ChunkStore } from '../documents/chunk.store';
import { DocumentsService } from '../documents/documents.service';
import { GeminiService } from '../ai/gemini.service';

const MAX_CHUNKS_FOR_SUMMARY = 24;

@Injectable()
export class SummariesService {
  constructor(
    private readonly chunkStore: ChunkStore,
    private readonly documents: DocumentsService,
    private readonly gemini: GeminiService,
  ) {}

  async generate(documentId: string, mode: 'quick' | 'detailed' | 'exam') {
    this.documents.findOneOrThrow(documentId);
    // Summaries need broad document coverage rather than query-relevance,
    // so we take the document's chunks in order (capped) instead of using
    // the BM25 search service, which is optimized for a specific question.
    const chunks = this.chunkStore.getForDocument(documentId).slice(0, MAX_CHUNKS_FOR_SUMMARY);
    const content = await this.gemini.summarize(mode, chunks);
    return { mode, content, generatedAt: new Date().toISOString() };
  }
}
