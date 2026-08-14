/**
 * Gemini's structured JSON output is untrusted input from the app's
 * perspective - it can hallucinate fields, wrong types, or wrap the JSON
 * in prose/markdown fences. These validators are the single choke point
 * that every AI JSON response passes through before it's ever sent to the
 * frontend or persisted. Anything malformed throws AiOutputInvalidError,
 * which callers turn into a friendly "please try again" response instead
 * of crashing or rendering broken data.
 */

export class AiOutputInvalidError extends Error {}

/** Strips markdown code fences if the model added them despite instructions. */
export function extractJson(raw: string): unknown {
  let text = raw.trim();
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) text = fenceMatch[1].trim();

  try {
    return JSON.parse(text);
  } catch {
    // Attempt to locate the outermost JSON object/array as a last resort.
    const start = Math.min(
      ...['{', '['].map((c) => (text.indexOf(c) === -1 ? Infinity : text.indexOf(c))),
    );
    const endBrace = text.lastIndexOf('}');
    const endBracket = text.lastIndexOf(']');
    const end = Math.max(endBrace, endBracket);
    if (start !== Infinity && end !== -1 && end > start) {
      try {
        return JSON.parse(text.slice(start, end + 1));
      } catch {
        throw new AiOutputInvalidError('AI returned a response that was not valid JSON.');
      }
    }
    throw new AiOutputInvalidError('AI returned a response that was not valid JSON.');
  }
}

export interface QuizQuestion {
  type: 'mcq' | 'true_false' | 'multiple_select';
  question: string;
  options: string[];
  correctAnswer: number;
  correctAnswers: number[] | null;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  topic: string;
}
export interface QuizPayload {
  title: string;
  questions: QuizQuestion[];
}

export function validateQuiz(raw: unknown): QuizPayload {
  if (typeof raw !== 'object' || raw === null) throw new AiOutputInvalidError('Quiz response was not an object.');
  const obj = raw as Record<string, unknown>;
  if (typeof obj.title !== 'string') throw new AiOutputInvalidError('Quiz is missing a title.');
  if (!Array.isArray(obj.questions) || obj.questions.length === 0) {
    throw new AiOutputInvalidError('Quiz has no questions.');
  }

  const questions: QuizQuestion[] = obj.questions.map((q: any, i: number) => {
    if (typeof q?.question !== 'string' || !q.question.trim()) {
      throw new AiOutputInvalidError(`Question ${i + 1} is missing question text.`);
    }
    if (!Array.isArray(q.options) || q.options.some((o: unknown) => typeof o !== 'string')) {
      throw new AiOutputInvalidError(`Question ${i + 1} has invalid options.`);
    }
    const type: QuizQuestion['type'] =
      q.type === 'true_false' || q.type === 'multiple_select' ? q.type : 'mcq';
    const correctAnswer = Number.isInteger(q.correctAnswer) ? q.correctAnswer : 0;
    if (correctAnswer < 0 || correctAnswer >= Math.max(q.options.length, 1)) {
      throw new AiOutputInvalidError(`Question ${i + 1} has an out-of-range correct answer.`);
    }
    return {
      type,
      question: q.question,
      options: q.options,
      correctAnswer,
      correctAnswers: Array.isArray(q.correctAnswers) ? q.correctAnswers.filter(Number.isInteger) : null,
      explanation: typeof q.explanation === 'string' ? q.explanation : '',
      difficulty: ['easy', 'medium', 'hard'].includes(q.difficulty) ? q.difficulty : 'medium',
      topic: typeof q.topic === 'string' && q.topic.trim() ? q.topic : 'General',
    };
  });

  return { title: obj.title, questions };
}

export interface Flashcard {
  front: string;
  back: string;
  topic: string;
}
export interface FlashcardsPayload {
  cards: Flashcard[];
}

export function validateFlashcards(raw: unknown): FlashcardsPayload {
  if (typeof raw !== 'object' || raw === null) throw new AiOutputInvalidError('Flashcard response was not an object.');
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.cards) || obj.cards.length === 0) {
    throw new AiOutputInvalidError('No flashcards were generated.');
  }
  const cards: Flashcard[] = obj.cards.map((c: any, i: number) => {
    if (typeof c?.front !== 'string' || typeof c?.back !== 'string') {
      throw new AiOutputInvalidError(`Flashcard ${i + 1} is malformed.`);
    }
    return {
      front: c.front,
      back: c.back,
      topic: typeof c.topic === 'string' && c.topic.trim() ? c.topic : 'General',
    };
  });
  return { cards };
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
export interface StudyPlanPayload {
  subject: string;
  examDate: string;
  days: StudyPlanDay[];
}

export function validateStudyPlan(raw: unknown): StudyPlanPayload {
  if (typeof raw !== 'object' || raw === null) throw new AiOutputInvalidError('Study plan response was not an object.');
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.days) || obj.days.length === 0) {
    throw new AiOutputInvalidError('Study plan has no days.');
  }
  const days: StudyPlanDay[] = obj.days.map((d: any, i: number) => {
    if (typeof d?.date !== 'string' || !Array.isArray(d?.tasks)) {
      throw new AiOutputInvalidError(`Day ${i + 1} of the study plan is malformed.`);
    }
    const tasks: StudyPlanTask[] = d.tasks.map((t: any) => ({
      title: typeof t.title === 'string' ? t.title : 'Study session',
      type: ['learn', 'revision', 'quiz', 'rest'].includes(t.type) ? t.type : 'learn',
      durationMinutes: Number.isFinite(t.durationMinutes) ? Math.max(5, t.durationMinutes) : 30,
      priority: ['high', 'medium', 'low'].includes(t.priority) ? t.priority : 'medium',
      topic: typeof t.topic === 'string' && t.topic.trim() ? t.topic : 'General',
    }));
    return {
      date: d.date,
      label: typeof d.label === 'string' ? d.label : d.date,
      tasks,
    };
  });
  return {
    subject: typeof obj.subject === 'string' ? obj.subject : '',
    examDate: typeof obj.examDate === 'string' ? obj.examDate : '',
    days,
  };
}
