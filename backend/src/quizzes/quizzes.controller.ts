import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { QuizzesService } from './quizzes.service';
import { GenerateQuizDto } from './dto/generate-quiz.dto';
import { SubmitQuizDto } from './dto/submit-quiz.dto';
import { RateLimit, RateLimitGuard } from '../common/guards/rate-limit.guard';

@Controller()
@UseGuards(RateLimitGuard)
export class QuizzesController {
  constructor(private readonly quizzesService: QuizzesService) {}

  @Post('documents/:id/quiz')
  @RateLimit({ name: 'quiz', limit: 5, windowMs: 60_000 })
  generate(@Param('id') id: string, @Body() dto: GenerateQuizDto) {
    return this.quizzesService.generate(id, dto);
  }

  @Get('quizzes')
  findAll() {
    return this.quizzesService.findAll();
  }

  @Get('quizzes/:quizId')
  findOne(@Param('quizId') quizId: string) {
    return this.quizzesService.findOneOrThrow(quizId);
  }

  @Post('quizzes/:quizId/submit')
  submit(@Param('quizId') quizId: string, @Body() dto: SubmitQuizDto) {
    return this.quizzesService.submit(quizId, dto);
  }
}
