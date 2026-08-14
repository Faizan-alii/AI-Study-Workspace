import { Injectable, Logger } from '@nestjs/common';
import { IngestionJob } from '../document.types';

type JobHandler = (job: IngestionJob) => Promise<void>;

/**
 * A deliberately small, in-process job queue.
 *
 * Why not just process the upload inline in the controller? Because PDF
 * extraction + chunking can take a few seconds for larger files, and the
 * HTTP request should return immediately with a document id so the
 * frontend can show a "Processing..." state instead of blocking the
 * upload request. This queue gives us that separation without pulling in
 * Redis/BullMQ, matching the "no extra infrastructure" constraint.
 *
 * It processes jobs sequentially (one at a time) with a simple FIFO array.
 * That's a deliberate simplification: study-tool uploads are infrequent
 * and small in volume, so a single worker loop is enough. The queue
 * interface (enqueue / onProcess) is narrow enough that swapping this for
 * BullMQ + Redis later would only mean rewriting this one file.
 */
@Injectable()
export class IngestionQueue {
  private readonly logger = new Logger(IngestionQueue.name);
  private queue: IngestionJob[] = [];
  private processing = false;
  private handler: JobHandler | null = null;

  /** Registered once by the worker at module init. */
  onProcess(handler: JobHandler) {
    this.handler = handler;
  }

  enqueue(job: IngestionJob) {
    this.queue.push(job);
    this.logger.log(`Enqueued ingestion job ${job.id} for document ${job.documentId}`);
    void this.drain();
  }

  private async drain() {
    if (this.processing) return;
    this.processing = true;

    while (this.queue.length > 0) {
      const job = this.queue.shift()!;
      if (!this.handler) {
        this.logger.warn('No handler registered for ingestion queue - dropping job');
        continue;
      }
      try {
        await this.handler(job);
      } catch (err) {
        this.logger.error(`Ingestion job ${job.id} failed unexpectedly`, err as Error);
      }
    }

    this.processing = false;
  }
}
