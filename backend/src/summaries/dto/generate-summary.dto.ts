import { IsIn } from 'class-validator';

export class GenerateSummaryDto {
  @IsIn(['quick', 'detailed', 'exam'])
  mode!: 'quick' | 'detailed' | 'exam';
}
