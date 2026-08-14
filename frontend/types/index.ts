export type DocumentStatus = 'uploaded' | 'extracting' | 'chunking' | 'indexing' | 'ready' | 'failed';

export interface StudyDocument {
  id: string;
  title: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  status: DocumentStatus;
  statusMessage: string | null;
  pageCount: number | null;
  wordCount: number | null;
  chunkCount: number | null;
  createdAt: string;
  updatedAt: string;
  error: string | null;
}

export interface ChatSource {
  document: string;
  approxPage: number;
  heading: string | null;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: ChatSource[];
  isStreaming?: boolean;
  error?: string;
}

export type QuestionType = 'mcq' | 'true_false' | 'multiple_select';
export type Difficulty = 'easy' | 'medium' | 'hard' | 'mixed';

export interface QuizQuestion {
  type: QuestionType;
  question: string;
  options: string[];
  correctAnswer: number;
  correctAnswers: number[] | null;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  topic: string;
}

export interface Quiz {
  id: string;
  documentId: string;
  documentTitle: string;
  title: string;
  questions: QuizQuestion[];
  difficulty: string;
  createdAt: string;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  documentId: string;
  answers: { questionIndex: number; selected: number | number[]; correct: boolean }[];
  scorePercent: number;
  correctCount: number;
  totalCount: number;
  strongTopics: string[];
  weakTopics: string[];
  completedAt: string;
}

export type FlashcardReviewState = 'unseen' | 'known' | 'review';

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  topic: string;
  state: FlashcardReviewState;
  reviewCount: number;
  lastReviewedAt: string | null;
  nextDueAt: string | null;
}

export interface FlashcardSet {
  id: string;
  documentId: string;
  documentTitle: string;
  topic: string | null;
  createdAt: string;
  cards: Flashcard[];
}

export type SummaryMode = 'quick' | 'detailed' | 'exam';

export interface Summary {
  mode: SummaryMode;
  content: string;
  generatedAt: string;
}

export interface StudyPlanTask {
  title: string;
  type: 'learn' | 'revision' | 'quiz' | 'rest';
  durationMinutes: number;
  priority: 'high' | 'medium' | 'low';
  topic: string;
}

export interface StudyPlanDay {
  date: string;
  label: string;
  tasks: StudyPlanTask[];
}

export interface StudyPlan {
  id: string;
  subject: string;
  examDate: string;
  createdAt: string;
  hoursPerDay: number;
  confidence: 'low' | 'medium' | 'high';
  days: StudyPlanDay[];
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
  recentActivity: { type: string; label: string; detail: string; at: string }[];
}

export interface ApiErrorPayload {
  statusCode: number;
  code: string;
  message: string;
}
