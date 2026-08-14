import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { FlashcardsService } from './flashcards.service';
import { GenerateFlashcardsDto, ReviewFlashcardDto } from './dto/generate-flashcards.dto';
import { RateLimit, RateLimitGuard } from '../common/guards/rate-limit.guard';

@Controller()
@UseGuards(RateLimitGuard)
export class FlashcardsController {
  constructor(private readonly flashcardsService: FlashcardsService) {}

  @Post('documents/:id/flashcards')
  @RateLimit({ name: 'flashcards', limit: 5, windowMs: 60_000 })
  generate(@Param('id') id: string, @Body() dto: GenerateFlashcardsDto) {
    return this.flashcardsService.generate(id, dto);
  }

  @Get('flashcards')
  findAll() {
    return this.flashcardsService.findAll();
  }

  @Get('flashcards/:setId')
  findOne(@Param('setId') setId: string) {
    return this.flashcardsService.findOneOrThrow(setId);
  }

  @Post('flashcards/:setId/cards/:cardId/review')
  review(@Param('setId') setId: string, @Param('cardId') cardId: string, @Body() dto: ReviewFlashcardDto) {
    return this.flashcardsService.review(setId, cardId, dto.result);
  }
}
