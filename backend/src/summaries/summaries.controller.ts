import { Body, Controller, Param, Post, UseGuards } from '@nestjs/common';
import { SummariesService } from './summaries.service';
import { GenerateSummaryDto } from './dto/generate-summary.dto';
import { RateLimit, RateLimitGuard } from '../common/guards/rate-limit.guard';

@Controller('documents')
@UseGuards(RateLimitGuard)
export class SummariesController {
  constructor(private readonly summariesService: SummariesService) {}

  @Post(':id/summary')
  @RateLimit({ name: 'summary', limit: 5, windowMs: 60_000 })
  generate(@Param('id') id: string, @Body() dto: GenerateSummaryDto) {
    return this.summariesService.generate(id, dto.mode);
  }
}
