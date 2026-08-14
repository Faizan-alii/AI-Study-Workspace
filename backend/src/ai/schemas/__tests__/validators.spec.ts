import { extractJson, validateQuiz, validateFlashcards, validateStudyPlan, AiOutputInvalidError } from '../validators';

describe('extractJson', () => {
  it('parses plain JSON', () => {
    expect(extractJson('{"a":1}')).toEqual({ a: 1 });
  });

  it('strips markdown code fences', () => {
    expect(extractJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
  });

  it('recovers JSON embedded in prose', () => {
    expect(extractJson('Sure, here you go:\n{"a":1}\nHope that helps!')).toEqual({ a: 1 });
  });

  it('throws for unparseable content', () => {
    expect(() => extractJson('not json at all')).toThrow(AiOutputInvalidError);
  });
});

describe('validateQuiz', () => {
  const validQuiz = {
    title: 'Test Quiz',
    questions: [
      {
        type: 'mcq',
        question: 'What is 2+2?',
        options: ['3', '4', '5', '6'],
        correctAnswer: 1,
        explanation: 'Basic arithmetic.',
        difficulty: 'easy',
        topic: 'Math',
      },
    ],
  };

  it('accepts a well-formed quiz', () => {
    const result = validateQuiz(validQuiz);
    expect(result.questions).toHaveLength(1);
    expect(result.questions[0].correctAnswer).toBe(1);
  });

  it('rejects a quiz with no questions', () => {
    expect(() => validateQuiz({ title: 'Empty', questions: [] })).toThrow(AiOutputInvalidError);
  });

  it('rejects a question with an out-of-range correct answer', () => {
    const bad = {
      title: 'Bad',
      questions: [{ ...validQuiz.questions[0], correctAnswer: 99 }],
    };
    expect(() => validateQuiz(bad)).toThrow(AiOutputInvalidError);
  });

  it('defaults an invalid difficulty to medium instead of throwing', () => {
    const bad = { title: 'T', questions: [{ ...validQuiz.questions[0], difficulty: 'impossible' }] };
    const result = validateQuiz(bad);
    expect(result.questions[0].difficulty).toBe('medium');
  });

  it('rejects a non-object payload', () => {
    expect(() => validateQuiz('nope')).toThrow(AiOutputInvalidError);
  });
});

describe('validateFlashcards', () => {
  it('accepts well-formed flashcards', () => {
    const result = validateFlashcards({ cards: [{ front: 'Q', back: 'A', topic: 'General' }] });
    expect(result.cards).toHaveLength(1);
  });

  it('rejects flashcards missing front/back', () => {
    expect(() => validateFlashcards({ cards: [{ front: 'Q' }] })).toThrow(AiOutputInvalidError);
  });

  it('rejects an empty card list', () => {
    expect(() => validateFlashcards({ cards: [] })).toThrow(AiOutputInvalidError);
  });
});

describe('validateStudyPlan', () => {
  it('accepts a well-formed plan and fills in missing task fields with sane defaults', () => {
    const result = validateStudyPlan({
      subject: 'OS',
      examDate: '2026-09-01',
      days: [{ date: '2026-08-20', label: 'Day 1', tasks: [{ title: 'Read Ch.1' }] }],
    });
    expect(result.days[0].tasks[0].durationMinutes).toBe(30);
    expect(result.days[0].tasks[0].type).toBe('learn');
  });

  it('rejects a plan with no days', () => {
    expect(() => validateStudyPlan({ subject: 'OS', examDate: '2026-09-01', days: [] })).toThrow(AiOutputInvalidError);
  });
});
