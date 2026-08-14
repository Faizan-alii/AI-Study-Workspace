import { IsArray, IsIn, IsInt, IsISO8601, IsString, Max, Min } from 'class-validator';

export class CreateStudyPlanDto {
  @IsString()
  subject!: string;

  @IsISO8601()
  examDate!: string;

  @IsInt()
  @Min(1)
  @Max(12)
  hoursPerDay!: number;

  @IsIn(['low', 'medium', 'high'])
  confidence!: 'low' | 'medium' | 'high';

  @IsArray()
  @IsString({ each: true })
  topics!: string[];
}
