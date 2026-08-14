import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { StudyPlanService } from './study-plan.service';
import { CreateStudyPlanDto } from './dto/create-study-plan.dto';
import { RateLimit, RateLimitGuard } from '../common/guards/rate-limit.guard';

@Controller('study-plan')
@UseGuards(RateLimitGuard)
export class StudyPlanController {
  constructor(private readonly studyPlanService: StudyPlanService) {}

  @Post()
  @RateLimit({ name: 'study-plan', limit: 5, windowMs: 60_000 })
  create(@Body() dto: CreateStudyPlanDto) {
    return this.studyPlanService.create(dto);
  }

  @Get()
  findAll() {
    return this.studyPlanService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.studyPlanService.findOneOrThrow(id);
  }
}
