import { IsArray, IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class GenerateQuizDto {
  @IsInt()
  @Min(1)
  @Max(20)
  numQuestions!: number;

  @IsIn(['easy', 'medium', 'hard', 'mixed'])
  difficulty!: 'easy' | 'medium' | 'hard' | 'mixed';

  @IsArray()
  @IsString({ each: true })
  questionTypes!: string[];

  @IsOptional()
  @IsString()
  topic?: string;
}
