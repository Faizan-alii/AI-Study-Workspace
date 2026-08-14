'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { cn } from '@/lib/utils/format';
import { Quiz, QuizAttempt } from '@/types';

type Answer = number | number[] | undefined;

export function QuizRunner({
  quiz,
  onSubmit,
  submitting,
}: {
  quiz: Quiz;
  onSubmit: (answers: { questionIndex: number; selected: number | number[] }[]) => void;
  submitting: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>(new Array(quiz.questions.length).fill(undefined));
  const [revealed, setRevealed] = useState(false);

  const question = quiz.questions[index];
  const isLast = index === quiz.questions.length - 1;
  const isMultiSelect = question.type === 'multiple_select';
  const currentAnswer = answers[index];

  const selectOption = (optionIndex: number) => {
    if (revealed) return;
    setAnswers((prev) => {
      const next = [...prev];
      if (isMultiSelect) {
        const existing = Array.isArray(next[index]) ? (next[index] as number[]) : [];
        next[index] = existing.includes(optionIndex)
          ? existing.filter((v) => v !== optionIndex)
          : [...existing, optionIndex];
      } else {
        next[index] = optionIndex;
      }
      return next;
    });
  };

  const checkAnswer = () => setRevealed(true);

  const goNext = () => {
    setRevealed(false);
    if (isLast) {
      onSubmit(
        answers.map((selected, questionIndex) => ({
          questionIndex,
          selected: selected ?? (quiz.questions[questionIndex].type === 'multiple_select' ? [] : -1),
        })),
      );
    } else {
      setIndex((i) => i + 1);
    }
  };

  const goPrev = () => {
    setRevealed(false);
    setIndex((i) => Math.max(0, i - 1));
  };

  const isOptionCorrect = (optionIndex: number) =>
    isMultiSelect ? (question.correctAnswers ?? []).includes(optionIndex) : question.correctAnswer === optionIndex;
  const isOptionSelected = (optionIndex: number) =>
    isMultiSelect
      ? Array.isArray(currentAnswer) && currentAnswer.includes(optionIndex)
      : currentAnswer === optionIndex;

  const canProceed = isMultiSelect
    ? Array.isArray(currentAnswer) && currentAnswer.length > 0
    : typeof currentAnswer === 'number';

  return (
    <div className="rounded-lg border border-border bg-surface px-6 py-7 sm:px-10 sm:py-10">
      <div className="flex items-center justify-between mb-4">
        <span className="stat-figure text-[12px] text-ink-400">
          Question {index + 1} of {quiz.questions.length}
        </span>
        <span className="text-[11px] text-ink-400 capitalize">{question.difficulty}</span>
      </div>
      <ProgressBar value={((index + (revealed ? 1 : 0)) / quiz.questions.length) * 100} className="!h-1" />

      <p className="font-serif text-[20px] leading-snug text-ink-900 mt-7 mb-7 max-w-prose">{question.question}</p>

      <div className="space-y-2 max-w-prose">
        {question.options.map((option, optionIndex) => {
          const selected = isOptionSelected(optionIndex);
          const correct = isOptionCorrect(optionIndex);
          let stateClasses = 'border-border hover:border-border-strong';
          if (revealed) {
            if (correct) stateClasses = 'border-sage bg-sage-subtle';
            else if (selected && !correct) stateClasses = 'border-danger bg-danger-subtle';
            else stateClasses = 'border-border opacity-50';
          } else if (selected) {
            stateClasses = 'border-accent bg-accent-subtle';
          }

          return (
            <button
              key={optionIndex}
              onClick={() => selectOption(optionIndex)}
              disabled={revealed}
              className={cn(
                'w-full flex items-center gap-3 rounded-md border px-4 py-3 text-left text-[13.5px] transition-colors duration-150',
                stateClasses,
              )}
            >
              <span
                className={cn(
                  'flex h-5 w-5 items-center justify-center text-[10px] font-semibold shrink-0',
                  isMultiSelect ? 'rounded-sm' : 'rounded-full',
                  'border',
                  selected || (revealed && correct) ? 'border-transparent' : 'border-ink-300 text-ink-400',
                )}
              >
                {revealed && correct && <Check className="h-3.5 w-3.5 text-sage" strokeWidth={2.5} />}
                {revealed && selected && !correct && <X className="h-3.5 w-3.5 text-danger" strokeWidth={2.5} />}
                {!revealed && String.fromCharCode(65 + optionIndex)}
              </span>
              <span className="text-ink-800">{option}</span>
            </button>
          );
        })}
      </div>

      {revealed && (
        <div className="mt-4 max-w-prose rounded-md bg-surface-muted px-4 py-3.5 text-[13px] text-ink-600 leading-relaxed">
          {question.explanation}
        </div>
      )}

      <div className="flex items-center justify-between mt-8">
        <Button variant="ghost" size="sm" onClick={goPrev} disabled={index === 0}>
          <ChevronLeft className="h-3.5 w-3.5" />
          Previous
        </Button>

        {!revealed ? (
          <Button size="sm" onClick={checkAnswer} disabled={!canProceed}>
            Check answer
          </Button>
        ) : (
          <Button size="sm" onClick={goNext} loading={isLast && submitting}>
            {isLast ? 'Submit quiz' : 'Next'}
            {!isLast && <ChevronRight className="h-3.5 w-3.5" />}
          </Button>
        )}
      </div>
    </div>
  );
}

export function QuizResult({ attempt, quiz }: { attempt: QuizAttempt; quiz: Quiz }) {
  return (
    <div className="rounded-lg border border-border bg-surface px-8 py-10 text-center">
      <p className="font-serif text-5xl text-ink-900">{attempt.scorePercent}%</p>
      <p className="text-[13.5px] text-ink-500 mt-2">
        {attempt.correctCount} of {attempt.totalCount} correct
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8 text-left max-w-lg mx-auto">
        {attempt.strongTopics.length > 0 && (
          <div className="rounded-md bg-sage-subtle px-4 py-3.5">
            <p className="text-[11px] font-semibold text-sage-text mb-1.5 uppercase tracking-wide">Strong areas</p>
            <ul className="text-[12.5px] text-ink-700 space-y-0.5">
              {attempt.strongTopics.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        )}
        {attempt.weakTopics.length > 0 && (
          <div className="rounded-md bg-warning-subtle px-4 py-3.5">
            <p className="text-[11px] font-semibold text-warning mb-1.5 uppercase tracking-wide">Needs review</p>
            <ul className="text-[12.5px] text-ink-700 space-y-0.5">
              {attempt.weakTopics.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
