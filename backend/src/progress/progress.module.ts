import { Module } from '@nestjs/common';
import { ProgressController } from './progress.controller';
import { ProgressService } from './progress.service';
import { QuizzesModule } from '../quizzes/quizzes.module';
import { FlashcardsModule } from '../flashcards/flashcards.module';
import { DocumentsModule } from '../documents/documents.module';

@Module({
  imports: [QuizzesModule, FlashcardsModule, DocumentsModule],
  controllers: [ProgressController],
  providers: [ProgressService],
  exports: [ProgressService],
})
export class ProgressModule {}
