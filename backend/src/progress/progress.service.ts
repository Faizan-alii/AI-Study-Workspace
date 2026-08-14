import { Injectable } from '@nestjs/common';
import { QuizzesService } from '../quizzes/quizzes.service';
import { FlashcardsService } from '../flashcards/flashcards.service';
import { DocumentsService } from '../documents/documents.service';
import { JsonStore } from '../common/utils/json-store';
import { v4 as uuid } from 'uuid';

export interface StudySession {
  id: string;
  documentId: string | null;
  kind: 'chat' | 'quiz' | 'flashcards' | 'summary' | 'study-plan';
  createdAt: string;
}

export interface RecommendedAction {
  title: string;
  reason: string;
  actionType: 'quiz' | 'flashcards' | 'study-plan' | 'upload';
  documentId?: string;
}

export interface ProgressSummary {
  documentsProcessed: number;
  quizzesCompleted: number;
  averageAccuracy: number;
  flashcardsReviewed: number;
  studySessions: number;
  accuracyTrend: { label: string; accuracy: number }[];
  weakTopics: string[];
  strongTopics: string[];
  recommendedActions: RecommendedAction[];
  recentActivity: {
    type: string;
    label: string;
    detail: string;
    at: string;
  }[];
}

/**
 * Progress has no dedicated store of its own beyond a lightweight session
 * log - everything else is derived on read from the quiz/flashcard stores
 * that already exist. This avoids duplicating state (and the bugs that
 * come from two copies of the same number drifting apart).
 */
@Injectable()
export class ProgressService {
  private sessions = new JsonStore<StudySession>('study_sessions.json');

  constructor(
    private readonly quizzes: QuizzesService,
    private readonly flashcards: FlashcardsService,
    private readonly documents: DocumentsService,
  ) {}

  logSession(kind: StudySession['kind'], documentId: string | null) {
    const session: StudySession = { id: uuid(), documentId, kind, createdAt: new Date().toISOString() };
    this.sessions.set(session.id, session);
  }

  summary(): ProgressSummary {
    const attempts = this.quizzes.allAttempts();
    const docs = this.documents.findAll();
    const flashcardSets = this.flashcards.findAll();
    const sessions = this.sessions.getAll();

    const documentsProcessed = docs.filter((d) => d.status === 'ready').length;
    const quizzesCompleted = attempts.length;
    const averageAccuracy =
      attempts.length > 0
        ? Math.round(attempts.reduce((sum, a) => sum + a.scorePercent, 0) / attempts.length)
        : 0;

    const flashcardsReviewed = flashcardSets.reduce(
      (sum, set) => sum + set.cards.filter((c) => c.state !== 'unseen').length,
      0,
    );

    // Last 7 attempts (oldest first) as a simple accuracy trend line.
    const recentAttempts = [...attempts].reverse().slice(-7);
    const accuracyTrend = recentAttempts.map((a, i) => ({
      label: `Quiz ${i + 1}`,
      accuracy: a.scorePercent,
    }));

    const weakCounts = new Map<string, number>();
    const strongCounts = new Map<string, number>();
    attempts.forEach((a) => {
      a.weakTopics.forEach((t) => weakCounts.set(t, (weakCounts.get(t) ?? 0) + 1));
      a.strongTopics.forEach((t) => strongCounts.set(t, (strongCounts.get(t) ?? 0) + 1));
    });
    const weakTopics = [...weakCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([t]) => t);
    const strongTopics = [...strongCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([t]) => t);

    const recommendedActions = this.buildRecommendations({
      docs,
      attempts,
      weakTopics,
      flashcardSets,
    });

    const recentActivity = [
      ...attempts.map((a) => ({
        type: 'quiz',
        label: 'Completed a quiz',
        detail: `${a.scorePercent}% (${a.correctCount}/${a.totalCount})`,
        at: a.completedAt,
      })),
      ...flashcardSets.map((s) => ({
        type: 'flashcards',
        label: 'Generated flashcards',
        detail: `${s.cards.length} cards from ${s.documentTitle}`,
        at: s.createdAt,
      })),
      ...sessions.map((s) => ({
        type: s.kind,
        label: `${s.kind.charAt(0).toUpperCase()}${s.kind.slice(1)} session`,
        detail: '',
        at: s.createdAt,
      })),
    ]
      .sort((a, b) => (a.at < b.at ? 1 : -1))
      .slice(0, 10);

    return {
      documentsProcessed,
      quizzesCompleted,
      averageAccuracy,
      flashcardsReviewed,
      studySessions: sessions.length,
      accuracyTrend,
      weakTopics,
      strongTopics,
      recommendedActions,
      recentActivity,
    };
  }

  private buildRecommendations(ctx: {
    docs: ReturnType<DocumentsService['findAll']>;
    attempts: ReturnType<QuizzesService['allAttempts']>;
    weakTopics: string[];
    flashcardSets: ReturnType<FlashcardsService['findAll']>;
  }): RecommendedAction[] {
    const actions: RecommendedAction[] = [];

    if (ctx.docs.length === 0) {
      actions.push({
        title: 'Upload your first document',
        reason: 'Your study workspace is empty - upload notes to get started.',
        actionType: 'upload',
      });
      return actions;
    }

    if (ctx.weakTopics.length > 0) {
      actions.push({
        title: `Review your weakest topic: ${ctx.weakTopics[0]}`,
        reason: `You've been missing questions on ${ctx.weakTopics[0]} across recent quizzes.`,
        actionType: 'quiz',
      });
    }

    const dueCards = ctx.flashcardSets
      .flatMap((s) => s.cards)
      .filter((c) => c.nextDueAt && new Date(c.nextDueAt) <= new Date()).length;
    if (dueCards > 0) {
      actions.push({
        title: `Review ${dueCards} flashcards`,
        reason: 'These are due for review based on your last study session.',
        actionType: 'flashcards',
      });
    }

    if (ctx.attempts.length === 0) {
      const readyDoc = ctx.docs.find((d) => d.status === 'ready');
      if (readyDoc) {
        actions.push({
          title: `Take your first quiz on ${readyDoc.title}`,
          reason: 'Test your understanding of what you just uploaded.',
          actionType: 'quiz',
          documentId: readyDoc.id,
        });
      }
    }

    if (actions.length === 0) {
      actions.push({
        title: 'Generate a study plan',
        reason: "You're on track - plan out the days before your next exam.",
        actionType: 'study-plan',
      });
    }

    return actions.slice(0, 4);
  }
}
