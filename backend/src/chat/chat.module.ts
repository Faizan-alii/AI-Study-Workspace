import { Module } from '@nestjs/common';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { SearchModule } from '../search/search.module';
import { AiModule } from '../ai/ai.module';
import { DocumentsModule } from '../documents/documents.module';

@Module({
  imports: [SearchModule, AiModule, DocumentsModule],
  controllers: [ChatController],
  providers: [ChatService],
})
export class ChatModule {}
