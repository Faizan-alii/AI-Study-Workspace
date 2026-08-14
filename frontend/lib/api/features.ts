import { api } from './client';
import {
  StudyDocument,
  Quiz,
  QuizAttempt,
  FlashcardSet,
  Summary,
  StudyPlan,
  ProgressSummary,
} from '@/types';

export const documentsApi = {
  list: () => api.get<StudyDocument[]>('/documents'),
  get: (id: string) => api.get<StudyDocument>(`/documents/${id}`),
  remove: (id: string) => api.delete<{ success: boolean }>(`/documents/${id}`),
  upload: (file: File, title?: string) => {
    const form = new FormData();
    form.append('file', file);
    if (title) form.append('title', title);
    return api.upload<StudyDocument>('/documents/upload', form);
  },
  statusStreamUrl: (id: string) => `${api.base}/documents/${id}/status`,
};

export const summariesApi = {
  generate: (documentId: string, mode: 'quick' | 'detailed' | 'exam') =>
    api.post<Summary>(`/documents/${documentId}/summary`, { mode }),
};

export const quizzesApi = {
  generate: (
    documentId: string,
    params: { numQuestions: number; difficulty: string; questionTypes: string[]; topic?: string },
  ) => api.post<Quiz>(`/documents/${documentId}/quiz`, params),
  list: () => api.get<Quiz[]>('/quizzes'),
  get: (quizId: string) => api.get<Quiz>(`/quizzes/${quizId}`),
  submit: (quizId: string, answers: { questionIndex: number; selected: number | number[] }[]) =>
    api.post<QuizAttempt>(`/quizzes/${quizId}/submit`, { answers }),
};

export const flashcardsApi = {
  generate: (documentId: string, params: { count: number; topic?: string }) =>
    api.post<FlashcardSet>(`/documents/${documentId}/flashcards`, params),
  list: () => api.get<FlashcardSet[]>('/flashcards'),
  get: (setId: string) => api.get<FlashcardSet>(`/flashcards/${setId}`),
  review: (setId: string, cardId: string, result: 'known' | 'review') =>
    api.post<FlashcardSet>(`/flashcards/${setId}/cards/${cardId}/review`, { result }),
};

export const studyPlanApi = {
  create: (params: {
    subject: string;
    examDate: string;
    hoursPerDay: number;
    confidence: 'low' | 'medium' | 'high';
    topics: string[];
  }) => api.post<StudyPlan>('/study-plan', params),
  list: () => api.get<StudyPlan[]>('/study-plan'),
  get: (id: string) => api.get<StudyPlan>(`/study-plan/${id}`),
};

export const progressApi = {
  summary: () => api.get<ProgressSummary>('/progress'),
};
