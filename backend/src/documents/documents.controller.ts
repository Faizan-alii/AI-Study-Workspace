import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  UploadedFile,
  UseInterceptors,
  Sse,
  MessageEvent,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { v4 as uuid } from 'uuid';
import { Observable, interval } from 'rxjs';
import { map, takeWhile, startWith } from 'rxjs/operators';
import { DocumentsService } from './documents.service';
import { UploadDocumentDto } from './dto/upload-document.dto';

@Controller('documents')
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: 'data/uploads',
        filename: (_req, file, cb) => {
          const unique = uuid();
          cb(null, `${unique}${extname(file.originalname)}`);
        },
      }),
      limits: { fileSize: 25 * 1024 * 1024 }, // hard ceiling; friendly message below
    }),
  )
  upload(@UploadedFile() file: Express.Multer.File, @Body() dto: UploadDocumentDto) {
    if (!file) {
      return { statusCode: 400, message: 'No file was uploaded.' };
    }
    // Returns quickly - ingestion happens asynchronously (see IngestionWorker)
    return this.documentsService.acceptUpload(file, dto.title);
  }

  @Get()
  findAll() {
    return this.documentsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.documentsService.findOneOrThrow(id);
  }

  /**
   * Server-Sent Events stream of processing status, so the frontend can
   * show live "Extracting… / Chunking… / Indexing… / Ready" progress
   * without a polling loop of its own. Closes automatically once the
   * document reaches a terminal state (ready/failed).
   */
  @Sse(':id/status')
  status(@Param('id') id: string): Observable<MessageEvent> {
    return interval(800).pipe(
      startWith(0),
      map(() => this.documentsService.findOneOrThrow(id)),
      map((doc) => ({ data: doc }) as MessageEvent),
      takeWhile((event: any) => {
        const status = event.data.status;
        return status !== 'ready' && status !== 'failed';
      }, true),
    );
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    this.documentsService.delete(id);
    return { success: true };
  }
}
