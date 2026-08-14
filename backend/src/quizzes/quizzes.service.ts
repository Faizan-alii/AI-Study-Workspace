import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { v4 as uuid } from 'uuid';
import { JsonStore } from '../common/utils/json-store';
import { ChunkStore } from '../documents/chunk.store';
import { DocumentsService } from '../documents/documents.service';
import { GeminiService } from '../ai/gemini.service';
import { SearchService } from '../search/search.service';
import { GenerateQuizDto } from './dto/generate-quiz.dto';
import { SubmitQuizDto } from './dto/submit-quiz.dto';
import { StoredQuiz, QuizAttempt, QuizAttemptAnswer } from './quiz.types';

const MAX_CHUNKS_FOR_QUIZ = 18;

@Injectable()
export class QuizzesService {
  private quizzes = new JsonStore<StoredQuiz>('quizzes.json');
  private attempts = new JsonStore<QuizAttempt>('quiz_attempts.json');

  constructor(
    private readonly chunkStore: ChunkStore,
    private readonly documents: DocumentsService,
    private readonly gemini: GeminiService,
    private readonly search: SearchService,
    private readonly events: EventEmitter2,
  ) {}

  async generate(documentId: string, dto: GenerateQuizDto): Promise<StoredQuiz> {
    const doc = this.documents.findOneOrThrow(documentId);

    const chunks = dto.topic
      ? this.search.search(dto.topic, [documentId], MAX_CHUNKS_FOR_QUIZ)
      : this.chunkStore.getForDocument(documentId).slice(0, MAX_CHUNKS_FOR_QUIZ);

    if (chunks.length === 0) {
      throw new BadRequestException('This document has no processed content to quiz from yet.');
    }

    const result = await this.gemini.generateQuiz({
      chunks,
      numQuestions: dto.numQuestions,
      difficulty: dto.difficulty,
      questionTypes: dto.questionTypes,
      topic: dto.topic,
    });

    const quiz: StoredQuiz = {
      id: uuid(),
      documentId,
      documentTitle: doc.title,
      title: result.title,
      questions: result.questions,
      difficulty: dto.difficulty,
      createdAt: new Date().toISOString(),
    };
    this.quizzes.set(quiz.id, quiz);
    this.events.emit('quiz.generated', { documentId, quizId: quiz.id, questionCount: quiz.questions.length });
    return quiz;
  }

  findOneOrThrow(id: string): StoredQuiz {
    const quiz = this.quizzes.get(id);
    if (!quiz) throw new NotFoundException('Quiz not found.');
    return quiz;
  }

  findAll(): StoredQuiz[] {
    return this.quizzes.getAll().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }

  submit(quizId: string, dto: SubmitQuizDto): QuizAttempt {
    const quiz = this.findOneOrThrow(quizId);

    const topicResults = new Map<string, { correct: number; total: number }>();
    const answers: QuizAttemptAnswer[] = dto.answers.map((a) => {
      const question = quiz.questions[a.questionIndex];
      if (!question) {
        throw new BadRequestException(`Invalid question index ${a.questionIndex}.`);
      }

      let correct: boolean;
      if (question.type === 'multiple_select' && question.correctAnswers) {
        const selectedArr = Array.isArray(a.selected) ? [...a.selected].sort() : [a.selected];
        const correctArr = [...question.correctAnswers].sort();
        correct =
          selectedArr.length === correctArr.length &&
          selectedArr.every((v, i) => v === correctArr[i]);
      } else {
        correct = a.selected === question.correctAnswer;
      }

      const stats = topicResults.get(question.topic) ?? { correct: 0, total: 0 };
      stats.total += 1;
      if (correct) stats.correct += 1;
      topicResults.set(question.topic, stats);

      return { questionIndex: a.questionIndex, selected: a.selected, correct };
    });

    const correctCount = answers.filter((a) => a.correct).length;
    const totalCount = quiz.questions.length;
    const scorePercent = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

    const strongTopics: string[] = [];
    const weakTopics: string[] = [];
    topicResults.forEach((stats, topic) => {
      const ratio = stats.correct / stats.total;
      if (ratio >= 0.75) strongTopics.push(topic);
      else if (ratio <= 0.5) weakTopics.push(topic);
    });

    const attempt: QuizAttempt = {
      id: uuid(),
      quizId,
      documentId: quiz.documentId,
      answers,
      scorePercent,
      correctCount,
      totalCount,
      strongTopics,
      weakTopics,
      completedAt: new Date().toISOString(),
    };
    this.attempts.set(attempt.id, attempt);
    this.events.emit('quiz.completed', {
      documentId: quiz.documentId,
      quizId,
      scorePercent,
      weakTopics,
    });
    return attempt;
  }

  allAttempts(): QuizAttempt[] {
    return this.attempts.getAll().sort((a, b) => (a.completedAt < b.completedAt ? 1 : -1));
  }
}
