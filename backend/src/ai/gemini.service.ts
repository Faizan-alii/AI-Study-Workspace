import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { DocumentChunk } from '../documents/document.types';
import {
  CHAT_SYSTEM_PROMPT,
  buildChatPrompt,
  buildSummaryPrompt,
  buildQuizPrompt,
  buildFlashcardsPrompt,
  buildStudyPlanPrompt,
} from './prompts/prompts';
import {
  extractJson,
  validateQuiz,
  validateFlashcards,
  validateStudyPlan,
  QuizPayload,
  FlashcardsPayload,
  StudyPlanPayload,
} from './schemas/validators';

/**
 * GeminiService is the ONLY place in the codebase that talks to the Gemini
 * API. Controllers call feature services (chat/quizzes/flashcards/...),
 * which call this service - never Gemini directly - so model selection,
 * key handling, and error normalization stay in one place.
 *
 * Cost/latency notes (see also README "AI Cost Reduction"):
 * - `fastModel` is used for chat and flashcards (short, frequent, latency
 *   sensitive).
 * - `reasoningModel` is used for exam-focused summaries and study plans
 *   (longer, less frequent, benefits from stronger reasoning).
 * - Every call is built from a small number of retrieved chunks, never a
 *   whole document (see SearchService), which bounds both token cost and
 *   response latency.
 */
@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);
  private client: GoogleGenerativeAI | null = null;

  constructor(private readonly config: ConfigService) {
    const apiKey = this.config.get<string>('gemini.apiKey');
    if (apiKey) {
      this.client = new GoogleGenerativeAI(apiKey);
    } else {
      this.logger.warn(
        'GEMINI_API_KEY is not set. AI features will return a clear configuration error until it is provided in backend/.env',
      );
    }
  }

  private getClient(): GoogleGenerativeAI {
    if (!this.client) {
      throw new ServiceUnavailableException(
        'AI features are not configured yet. Add GEMINI_API_KEY to backend/.env and restart the server.',
      );
    }
    return this.client;
  }

  private model(kind: 'fast' | 'reasoning', systemInstruction?: string) {
    const modelName =
      kind === 'fast'
        ? this.config.get<string>('gemini.fastModel')!
        : this.config.get<string>('gemini.reasoningModel')!;
    return this.getClient().getGenerativeModel({ model: modelName, systemInstruction });
  }

  // ---------------------------------------------------------------------
  // Chat (non-streaming, used internally as a fallback / by tests)
  // ---------------------------------------------------------------------
  async chat(question: string, chunks: DocumentChunk[]): Promise<string> {
    const model = this.model('fast', CHAT_SYSTEM_PROMPT);
    const result = await this.safeCall(() => model.generateContent(buildChatPrompt(question, chunks)));
    return result.response.text();
  }

  /**
   * Streaming chat - yields text deltas as they arrive from Gemini so the
   * HTTP layer can forward them to the browser via SSE immediately instead
   * of buffering the entire response.
   */
  async *streamChat(question: string, chunks: DocumentChunk[]): AsyncGenerator<string> {
    const model = this.model('fast', CHAT_SYSTEM_PROMPT);
    const result = await this.safeCall(() =>
      model.generateContentStream(buildChatPrompt(question, chunks)),
    );
    for await (const chunk of result.stream) {
      const text = chunk.text();
      if (text) yield text;
    }
  }

  // ---------------------------------------------------------------------
  // Summaries
  // ---------------------------------------------------------------------
  async summarize(mode: 'quick' | 'detailed' | 'exam', chunks: DocumentChunk[]): Promise<string> {
    const kind = mode === 'exam' ? 'reasoning' : 'fast';
    const model = this.model(kind);
    const result = await this.safeCall(() => model.generateContent(buildSummaryPrompt(mode, chunks)));
    return result.response.text();
  }

  // ---------------------------------------------------------------------
  // Quizzes
  // ---------------------------------------------------------------------
  async generateQuiz(params: {
    chunks: DocumentChunk[];
    numQuestions: number;
    difficulty: 'easy' | 'medium' | 'hard' | 'mixed';
    questionTypes: string[];
    topic?: string;
  }): Promise<QuizPayload> {
    const model = this.model('fast');
    const result = await this.safeCall(() =>
      model.generateContent(buildQuizPrompt(params)),
    );
    const json = extractJson(result.response.text());
    return validateQuiz(json);
  }

  // ---------------------------------------------------------------------
  // Flashcards
  // ---------------------------------------------------------------------
  async generateFlashcards(params: {
    chunks: DocumentChunk[];
    count: number;
    topic?: string;
  }): Promise<FlashcardsPayload> {
    const model = this.model('fast');
    const result = await this.safeCall(() =>
      model.generateContent(buildFlashcardsPrompt(params)),
    );
    const json = extractJson(result.response.text());
    return validateFlashcards(json);
  }

  // ---------------------------------------------------------------------
  // Study plan
  // ---------------------------------------------------------------------
  async generateStudyPlan(params: {
    subject: string;
    examDate: string;
    hoursPerDay: number;
    confidence: 'low' | 'medium' | 'high';
    topics: string[];
  }): Promise<StudyPlanPayload> {
    const model = this.model('reasoning');
    const today = new Date().toISOString().slice(0, 10);
    const result = await this.safeCall(() =>
      model.generateContent(buildStudyPlanPrompt({ ...params, today })),
    );
    const json = extractJson(result.response.text());
    return validateStudyPlan(json);
  }

  // ---------------------------------------------------------------------
  private async safeCall<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (err: any) {
      this.logger.error('Gemini API call failed', err?.stack ?? String(err));
      if (err?.status === 429) {
        throw new ServiceUnavailableException(
          'The AI service is receiving too many requests right now. Please try again in a moment.',
        );
      }
      if (err?.status === 401 || err?.status === 403) {
        throw new ServiceUnavailableException(
          'AI service authentication failed. Please check the configured GEMINI_API_KEY.',
        );
      }
      throw new ServiceUnavailableException(
        "We couldn't reach the AI service. Please try again in a moment.",
      );
    }
  }
}
