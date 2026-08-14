import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import configuration from './config/configuration';
import { HealthController } from './common/health.controller';

import { DocumentsModule } from './documents/documents.module';
import { AiModule } from './ai/ai.module';
import { SearchModule } from './search/search.module';
import { ChatModule } from './chat/chat.module';
import { SummariesModule } from './summaries/summaries.module';
import { QuizzesModule } from './quizzes/quizzes.module';
import { FlashcardsModule } from './flashcards/flashcards.module';
import { StudyPlanModule } from './study-plan/study-plan.module';
import { ProgressModule } from './progress/progress.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuration] }),
    // Lightweight application-level event bus (document.uploaded,
    // document.ready, quiz.completed, etc.) - no message broker needed.
    EventEmitterModule.forRoot(),

    DocumentsModule,
    AiModule,
    SearchModule,
    ChatModule,
    SummariesModule,
    QuizzesModule,
    FlashcardsModule,
    StudyPlanModule,
    ProgressModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
