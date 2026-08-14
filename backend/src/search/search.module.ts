import { Module } from '@nestjs/common';
import { SearchService } from './search.service';
import { DocumentsModule } from '../documents/documents.module';

@Module({
  imports: [DocumentsModule],
  providers: [SearchService],
  exports: [SearchService],
})
export class SearchModule {}
