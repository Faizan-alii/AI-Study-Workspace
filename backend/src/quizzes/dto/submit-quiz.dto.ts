import { IsArray, IsInt, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class QuizAnswerDto {
  @IsInt()
  questionIndex!: number;

  // Can be a single index (MCQ/true-false) or array (multiple-select) -
  // validated loosely here, normalized in the service.
  selected!: number | number[];
}

export class SubmitQuizDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuizAnswerDto)
  answers!: QuizAnswerDto[];
}
