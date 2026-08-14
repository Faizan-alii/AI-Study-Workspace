import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ConfigService } from '@nestjs/config';
import { IngestionQueue } from './ingestion.queue';
import { ExtractionService, EmptyDocumentError, ExtractionFailedError, UnsupportedFileError } from './extraction.service';
import { chunkDocumentText } from './chunking.util';
import { IngestionJob, DocumentChunk } from '../document.types';
import { DocumentsStore } from '../documents.store';
import { ChunkStore } from '../chunk.store';
import { v4 as uuid } from 'uuid';

/**
 * The worker is the consumer side of the ingestion queue. It is registered
 * once at boot and runs the full pipeline for every job:
 *
 *   extract -> normalize -> chunk -> persist chunks -> mark ready
 *
 * Progress is broadcast via domain events at each stage so the HTTP layer
 * (status endpoint / SSE stream) can reflect real-time progress without the
 * worker needing to know anything about HTTP.
 */
@Injectable()
export class IngestionWorker implements OnModuleInit {
  private readonly logger = new Logger(IngestionWorker.name);

  constructor(
    private readonly queue: IngestionQueue,
    private readonly extraction: ExtractionService,
    private readonly documents: DocumentsStore,
    private readonly chunks: ChunkStore,
    private readonly events: EventEmitter2,
    private readonly config: ConfigService,
  ) {}

  onModuleInit() {
    this.queue.onProcess((job) => this.process(job));
  }

  private async process(job: IngestionJob): Promise<void> {
    const { documentId } = job;
    this.logger.log(`Starting ingestion for document ${documentId}`);

    try {
      // --- Stage 1: extraction ---
      this.updateStatus(documentId, 'extracting', 'Extracting text from document…');
      this.events.emit('document.processing.started', { documentId });

      const { text, pageCount } = await this.extraction.extract(job.filePath, job.mimeType);
      this.events.emit('document.text.extracted', { documentId, pageCount });

      const maxChars = this.config.get<number>('ingestion.maxDocumentChars')!;
      const trimmedText = text.length > maxChars ? text.slice(0, maxChars) : text;
      if (text.length > maxChars) {
        this.logger.warn(
          `Document ${documentId} exceeded max size (${text.length} > ${maxChars} chars) - truncating`,
        );
      }

      // --- Stage 2: chunking ---
      this.updateStatus(documentId, 'chunking', 'Splitting content into study sections…');
      const chunkSize = this.config.get<number>('ingestion.chunkSizeChars')!;
      const overlap = this.config.get<number>('ingestion.chunkOverlapChars')!;
      const built = chunkDocumentText(trimmedText, chunkSize, overlap);

      if (built.length === 0) {
        throw new EmptyDocumentError('No readable content could be extracted from this document.');
      }

      // --- Stage 3: indexing (build searchable representation) ---
      this.updateStatus(documentId, 'indexing', 'Building searchable study index…');
      const approxCharsPerPage = pageCount && pageCount > 0 ? trimmedText.length / pageCount : 0;
      let runningOffset = 0;
      const chunkRecords: DocumentChunk[] = built.map((chunk, index) => {
        const approxPage =
          approxCharsPerPage > 0 ? Math.max(1, Math.ceil(runningOffset / approxCharsPerPage)) : 1;
        runningOffset += chunk.text.length;
        return {
          id: uuid(),
          documentId,
          index,
          heading: chunk.heading,
          text: chunk.text,
          approxPage,
        };
      });
      this.chunks.replaceForDocument(documentId, chunkRecords);
      this.events.emit('document.chunked', { documentId, chunkCount: chunkRecords.length });

      const wordCount = trimmedText.split(/\s+/).filter(Boolean).length;

      // --- Stage 4: ready ---
      this.documents.update(documentId, {
        status: 'ready',
        statusMessage: null,
        pageCount: pageCount,
        wordCount,
        chunkCount: chunkRecords.length,
        updatedAt: new Date().toISOString(),
        error: null,
      });
      this.events.emit('document.ready', { documentId });
      this.logger.log(`Ingestion complete for document ${documentId} (${chunkRecords.length} chunks)`);
    } catch (err) {
      const message = this.friendlyMessage(err);
      this.logger.error(`Ingestion failed for document ${documentId}: ${message}`);
      this.documents.update(documentId, {
        status: 'failed',
        statusMessage: null,
        error: message,
        updatedAt: new Date().toISOString(),
      });
      this.events.emit('document.processing.failed', { documentId, message });
    }
  }

  private updateStatus(documentId: string, status: 'extracting' | 'chunking' | 'indexing', message: string) {
    this.documents.update(documentId, {
      status,
      statusMessage: message,
      updatedAt: new Date().toISOString(),
    });
  }

  private friendlyMessage(err: unknown): string {
    if (
      err instanceof EmptyDocumentError ||
      err instanceof ExtractionFailedError ||
      err instanceof UnsupportedFileError
    ) {
      return err.message;
    }
    return "We couldn't finish processing this document. Please try again.";
  }
}
