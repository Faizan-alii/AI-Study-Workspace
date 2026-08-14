import { Module } from '@nestjs/common';
import { SummariesController } from './summaries.controller';
import { SummariesService } from './summaries.service';
import { DocumentsModule } from '../documents/documents.module';
import { AiModule } from '../ai/ai.module';

@Module({
  imports: [DocumentsModule, AiModule],
  controllers: [SummariesController],
  providers: [SummariesService],
})
export class SummariesModule {}
