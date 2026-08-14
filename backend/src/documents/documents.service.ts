import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { v4 as uuid } from 'uuid';
import * as path from 'path';
import { DocumentsStore } from './documents.store';
import { ChunkStore } from './chunk.store';
import { IngestionQueue } from './ingestion/ingestion.queue';
import { StudyDocument } from './document.types';

const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'text/plain', 'text/markdown']);
const ALLOWED_EXTENSIONS = new Set(['.pdf', '.txt', '.md']);

@Injectable()
export class DocumentsService {
  constructor(
    private readonly documents: DocumentsStore,
    private readonly chunks: ChunkStore,
    private readonly queue: IngestionQueue,
    private readonly events: EventEmitter2,
  ) {}

  /**
   * Fast path: validate + persist metadata + enqueue a job, then return
   * immediately. Actual extraction/chunking happens asynchronously in the
   * IngestionWorker so the upload request never blocks on it.
   */
  acceptUpload(file: Express.Multer.File, title: string | undefined): StudyDocument {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(file.mimetype) && !ALLOWED_EXTENSIONS.has(ext)) {
      throw new BadRequestException(
        'Unsupported file type. Please upload a PDF, TXT, or Markdown file.',
      );
    }
    if (file.size === 0) {
      throw new BadRequestException('This file is empty.');
    }

    const now = new Date().toISOString();
    const doc: StudyDocument = {
      id: uuid(),
      title: title?.trim() || this.titleFromFileName(file.originalname),
      fileName: file.originalname,
      storedFileName: path.basename(file.path),
      mimeType: file.mimetype || this.mimeFromExt(ext),
      sizeBytes: file.size,
      status: 'uploaded',
      statusMessage: 'Queued for processing…',
      pageCount: null,
      wordCount: null,
      chunkCount: null,
      createdAt: now,
      updatedAt: now,
      error: null,
    };

    this.documents.create(doc);
    this.events.emit('document.uploaded', { documentId: doc.id });

    this.queue.enqueue({
      id: uuid(),
      documentId: doc.id,
      filePath: file.path,
      mimeType: doc.mimeType,
      createdAt: now,
    });

    return doc;
  }

  findAll(): StudyDocument[] {
    return this.documents.findAll();
  }

  findOneOrThrow(id: string): StudyDocument {
    const doc = this.documents.findOne(id);
    if (!doc) throw new NotFoundException('Document not found.');
    return doc;
  }

  delete(id: string): void {
    this.findOneOrThrow(id);
    this.chunks.deleteForDocument(id);
    this.documents.delete(id);
  }

  private titleFromFileName(fileName: string): string {
    return fileName.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim();
  }

  private mimeFromExt(ext: string): string {
    if (ext === '.pdf') return 'application/pdf';
    if (ext === '.md') return 'text/markdown';
    return 'text/plain';
  }
}
