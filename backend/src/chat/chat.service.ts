import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { SearchService } from '../search/search.service';
import { GeminiService } from '../ai/gemini.service';
import { DocumentsService } from '../documents/documents.service';
import { DocumentChunk } from '../documents/document.types';

export interface ChatSource {
  document: string;
  approxPage: number;
  heading: string | null;
}

@Injectable()
export class ChatService {
  constructor(
    private readonly search: SearchService,
    private readonly gemini: GeminiService,
    private readonly documents: DocumentsService,
    private readonly events: EventEmitter2,
  ) {}

  /**
   * Retrieves relevant chunks then streams Gemini's answer token-by-token.
   * Yields plain text deltas; the controller is responsible for framing
   * them as SSE. Emits a final `sources` marker payload the caller can
   * separate from prose via the returned `getSources()` closure pattern.
   */
  retrieveContext(documentId: string, question: string): { chunks: DocumentChunk[]; doc: ReturnType<DocumentsService['findOneOrThrow']> } {
    const doc = this.documents.findOneOrThrow(documentId);
    const chunks = this.search.search(question, [documentId]);
    return { chunks, doc };
  }

  async *streamAnswer(documentId: string, question: string): AsyncGenerator<{ type: 'token' | 'sources'; data: any }> {
    const { chunks, doc } = this.retrieveContext(documentId, question);

    for await (const token of this.gemini.streamChat(question, chunks)) {
      yield { type: 'token', data: token };
    }

    const sources: ChatSource[] = chunks.map((c) => ({
      document: doc.title,
      approxPage: c.approxPage,
      heading: c.heading,
    }));
    yield { type: 'sources', data: sources };

    this.events.emit('chat.message.answered', { documentId, question });
  }
}
