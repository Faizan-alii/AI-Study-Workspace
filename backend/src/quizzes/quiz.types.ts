import { QuizQuestion } from '../ai/schemas/validators';

export interface StoredQuiz {
  id: string;
  documentId: string;
  documentTitle: string;
  title: string;
  questions: QuizQuestion[];
  difficulty: string;
  createdAt: string;
}

export interface QuizAttemptAnswer {
  questionIndex: number;
  selected: number | number[];
  correct: boolean;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  documentId: string;
  answers: QuizAttemptAnswer[];
  scorePercent: number;
  correctCount: number;
  totalCount: number;
  strongTopics: string[];
  weakTopics: string[];
  completedAt: string;
}
