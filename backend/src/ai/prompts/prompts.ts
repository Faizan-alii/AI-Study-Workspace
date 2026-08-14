import { DocumentChunk } from '../../documents/document.types';

/**
 * All prompt construction lives here so wording can be tuned/audited in
 * one place, and so controllers/services never build prompt strings
 * themselves (keeps "prompt injection surface" contained and reviewable).
 */

function formatContext(chunks: DocumentChunk[]): string {
  if (chunks.length === 0) return '(no matching content found in the uploaded document)';
  return chunks
    .map(
      (c, i) =>
        `[Source ${i + 1} | approx. page ${c.approxPage}${c.heading ? ` | "${c.heading}"` : ''}]\n${c.text}`,
    )
    .join('\n\n---\n\n');
}

export const CHAT_SYSTEM_PROMPT = `You are the study assistant inside "AI Study Workspace". You help a student understand their own uploaded course material.

Rules:
- Answer primarily using the CONTEXT sections provided below, which are excerpts retrieved from the student's uploaded documents.
- If the context fully answers the question, answer confidently and cite which Source number(s) you used, e.g. "(Source 2)".
- If the context is only partially relevant, answer what you can from it, then clearly say what part is general knowledge, not from their document.
- If the context has nothing useful, say so plainly - e.g. "I couldn't find this in your uploaded material" - before optionally giving a brief general-knowledge answer clearly labeled as such.
- Never fabricate a page number or source that isn't in the context.
- Be concise, clear, and pedagogical. Use short paragraphs, bullet points, or numbered steps where helpful.`;

export function buildChatPrompt(question: string, chunks: DocumentChunk[]): string {
  return `CONTEXT:\n${formatContext(chunks)}\n\nSTUDENT QUESTION:\n${question}`;
}

export function buildSummaryPrompt(
  mode: 'quick' | 'detailed' | 'exam',
  chunks: DocumentChunk[],
): string {
  const context = formatContext(chunks);
  if (mode === 'quick') {
    return `Summarize the following study material in a short, high-level overview (5-8 bullet points, plain language).\n\n${context}`;
  }
  if (mode === 'detailed') {
    return `Write a detailed, well-structured summary of the following study material. Use headings for major topics and bullet points for sub-points. Preserve important terminology.\n\n${context}`;
  }
  return `Create an exam-focused study summary of the following material. Return it with these exact section headings, each as a markdown heading:
## Key Concepts
## Important Definitions
## Formulas
## Likely Exam Questions
## Common Confusions
## Quick Revision

Only include a "Formulas" section with real content if formulas are actually present in the material; otherwise write "Not applicable to this material." under it.

MATERIAL:\n${context}`;
}

export function buildQuizPrompt(params: {
  chunks: DocumentChunk[];
  numQuestions: number;
  difficulty: 'easy' | 'medium' | 'hard' | 'mixed';
  questionTypes: string[];
  topic?: string;
}): string {
  const { chunks, numQuestions, difficulty, questionTypes, topic } = params;
  return `Generate a quiz strictly from the study material below.

Requirements:
- Exactly ${numQuestions} questions.
- Difficulty: ${difficulty}${difficulty === 'mixed' ? ' (vary difficulty across questions)' : ''}.
- Allowed question types: ${questionTypes.join(', ')}.
${topic ? `- Focus on this topic if present in the material: ${topic}.` : ''}
- Every question must be answerable from the material provided.
- For MCQ and multiple-select questions, provide exactly 4 options.
- correctAnswer is the 0-based index of the correct option for MCQ/true-false. For multiple-select, correctAnswers is an array of 0-based indices.
- Include a short explanation for every question referencing the relevant concept.
- Tag every question with a concise "topic" label (2-4 words) describing the concept it tests, so weak areas can be tracked later.

Respond with ONLY valid JSON, no markdown fences, matching exactly this shape:
{
  "title": string,
  "questions": [
    {
      "type": "mcq" | "true_false" | "multiple_select",
      "question": string,
      "options": string[],
      "correctAnswer": number,
      "correctAnswers": number[] | null,
      "explanation": string,
      "difficulty": "easy" | "medium" | "hard",
      "topic": string
    }
  ]
}

STUDY MATERIAL:\n${formatContext(chunks)}`;
}

export function buildFlashcardsPrompt(params: { chunks: DocumentChunk[]; count: number; topic?: string }): string {
  const { chunks, count, topic } = params;
  return `Generate ${count} flashcards strictly from the study material below.
${topic ? `Focus on this topic if present: ${topic}.` : ''}
Each flashcard should test one clear concept, term, or fact. The "front" should be a short question or term, and the "back" should be a concise, accurate answer/explanation (1-3 sentences).

Respond with ONLY valid JSON, no markdown fences, matching exactly:
{
  "cards": [
    { "front": string, "back": string, "topic": string }
  ]
}

STUDY MATERIAL:\n${formatContext(chunks)}`;
}

export function buildStudyPlanPrompt(params: {
  subject: string;
  examDate: string;
  hoursPerDay: number;
  confidence: 'low' | 'medium' | 'high';
  topics: string[];
  today: string;
}): string {
  const { subject, examDate, hoursPerDay, confidence, topics, today } = params;
  return `Create a day-by-day study plan.

Subject: ${subject}
Today's date: ${today}
Exam date: ${examDate}
Available study time: ${hoursPerDay} hours/day
Current confidence level: ${confidence}
Topics to cover: ${topics.length ? topics.join(', ') : '(not specified - infer reasonable topics for this subject)'}

Requirements:
- Create one entry per day from today until the exam date (inclusive), capped at 21 days max - if the range is longer, focus on the final 21 days and note that earlier days should be self-directed review.
- Each day should have 1-3 concrete tasks with a realistic duration in minutes that fits within ${hoursPerDay * 60} minutes/day.
- Distribute topics across days rather than cramming everything at once; low confidence topics should appear earlier and be revisited.
- Include periodic revision sessions and at least one quiz/self-test session before the exam.
- The final day or two before the exam should be lighter, revision-focused, and lower-stress.

Respond with ONLY valid JSON, no markdown fences, matching exactly:
{
  "subject": string,
  "examDate": string,
  "days": [
    {
      "date": string,
      "label": string,
      "tasks": [
        { "title": string, "type": "learn" | "revision" | "quiz" | "rest", "durationMinutes": number, "priority": "high" | "medium" | "low", "topic": string }
      ]
    }
  ]
}`;
}
