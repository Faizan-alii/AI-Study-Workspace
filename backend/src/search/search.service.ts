import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChunkStore } from '../documents/chunk.store';
import { DocumentChunk } from '../documents/document.types';

/**
 * SEARCH ARCHITECTURE
 * --------------------
 * There is no vector database in this project, so retrieval is implemented
 * as a lightweight local BM25-style keyword search over each document's
 * chunks:
 *
 *   query -> normalize -> tokenize -> score every chunk (BM25) -> top K
 *
 * This is not semantic search - it won't catch pure paraphrases with zero
 * shared vocabulary - but for study material (technical terms, named
 * concepts) keyword overlap is a strong, cheap signal, and the top-K
 * chunks are still handed to Gemini, which supplies the semantic
 * understanding on top of the retrieved text.
 *
 * The `SearchService.search()` interface (query in, ranked chunks out) is
 * intentionally the only thing the rest of the app depends on. Swapping
 * this implementation for embeddings + a vector DB later is a change
 * local to this file.
 */

interface ScoredChunk {
  chunk: DocumentChunk;
  score: number;
}

const STOPWORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'to', 'of',
  'and', 'or', 'in', 'on', 'for', 'with', 'as', 'by', 'at', 'it', 'this',
  'that', 'these', 'those', 'what', 'which', 'who', 'how', 'why', 'do',
  'does', 'did', 'i', 'you', 'me', 'my', 'we', 'our', 'from', 'about',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

@Injectable()
export class SearchService {
  constructor(
    private readonly chunkStore: ChunkStore,
    private readonly config: ConfigService,
  ) {}

  /**
   * Rank chunks from the given documents against a query using BM25.
   * documentIds: [] or undefined means "search across all provided ids".
   */
  search(query: string, documentIds: string[], topK?: number): DocumentChunk[] {
    const chunks = this.chunkStore.getForDocuments(documentIds);
    if (chunks.length === 0) return [];

    const queryTerms = tokenize(query);
    if (queryTerms.length === 0) {
      // No usable keywords (e.g. "?") - fall back to the first few chunks
      // of each document so Gemini still has some grounding context.
      return chunks.slice(0, topK ?? this.config.get<number>('search.topK')!);
    }

    const k1 = 1.5;
    const b = 0.75;

    const docTokens = chunks.map((c) => tokenize(c.text));
    const avgLen = docTokens.reduce((sum, t) => sum + t.length, 0) / docTokens.length;

    // Document frequency per term across this chunk set
    const df = new Map<string, number>();
    docTokens.forEach((tokens) => {
      const seen = new Set(tokens);
      seen.forEach((t) => df.set(t, (df.get(t) ?? 0) + 1));
    });
    const n = chunks.length;

    const scored: ScoredChunk[] = chunks.map((chunk, i) => {
      const tokens = docTokens[i];
      const termFreq = new Map<string, number>();
      tokens.forEach((t) => termFreq.set(t, (termFreq.get(t) ?? 0) + 1));

      let score = 0;
      for (const term of queryTerms) {
        const tf = termFreq.get(term) ?? 0;
        if (tf === 0) continue;
        const docFreq = df.get(term) ?? 0;
        const idf = Math.log(1 + (n - docFreq + 0.5) / (docFreq + 0.5));
        const denom = tf + k1 * (1 - b + (b * tokens.length) / (avgLen || 1));
        score += idf * ((tf * (k1 + 1)) / (denom || 1));
      }

      // Small boost for chunks whose heading directly matches a query term.
      if (chunk.heading) {
        const headingTokens = new Set(tokenize(chunk.heading));
        if (queryTerms.some((t) => headingTokens.has(t))) score *= 1.15;
      }

      return { chunk, score };
    });

    return scored
      .filter((s) => s.score > 0)
      .sort((a, b2) => b2.score - a.score)
      .slice(0, topK ?? this.config.get<number>('search.topK')!)
      .map((s) => s.chunk);
  }
}
