import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class GenerateFlashcardsDto {
  @IsInt()
  @Min(1)
  @Max(30)
  count!: number;

  @IsOptional()
  @IsString()
  topic?: string;
}

export class ReviewFlashcardDto {
  @IsIn(['known', 'review'])
  result!: 'known' | 'review';
}
