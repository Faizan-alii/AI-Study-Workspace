import { Module } from '@nestjs/common';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';
import { DocumentsStore } from './documents.store';
import { ChunkStore } from './chunk.store';
import { IngestionQueue } from './ingestion/ingestion.queue';
import { IngestionWorker } from './ingestion/ingestion.worker';
import { ExtractionService } from './ingestion/extraction.service';

@Module({
  controllers: [DocumentsController],
  providers: [
    DocumentsService,
    DocumentsStore,
    ChunkStore,
    IngestionQueue,
    IngestionWorker,
    ExtractionService,
  ],
  exports: [DocumentsStore, ChunkStore, DocumentsService],
})
export class DocumentsModule {}
