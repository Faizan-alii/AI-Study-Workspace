import { Injectable } from '@nestjs/common';
import { JsonStore } from '../common/utils/json-store';
import { DocumentChunk } from './document.types';

/**
 * Chunks are stored keyed by documentId -> chunk[] (rather than one row
 * per chunk) since they are always read/written per-document, which keeps
 * the on-disk JSON store simple and avoids scanning all chunks for every
 * lookup.
 */
@Injectable()
export class ChunkStore {
  private store = new JsonStore<DocumentChunk[]>('chunks.json');

  replaceForDocument(documentId: string, chunks: DocumentChunk[]): void {
    this.store.set(documentId, chunks);
  }

  getForDocument(documentId: string): DocumentChunk[] {
    return this.store.get(documentId) ?? [];
  }

  getForDocuments(documentIds: string[]): DocumentChunk[] {
    return documentIds.flatMap((id) => this.getForDocument(id));
  }

  deleteForDocument(documentId: string): void {
    this.store.delete(documentId);
  }
}
