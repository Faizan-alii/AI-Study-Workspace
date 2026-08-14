'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ListChecks } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { documentsApi, quizzesApi } from '@/lib/api/features';
import { DocumentSelector } from '@/features/chat/DocumentSelector';
import { QuizConfigForm, QuizConfig } from '@/features/quizzes/QuizConfigForm';
import { QuizRunner, QuizResult } from '@/features/quizzes/QuizRunner';
import { ProgressSteps } from '@/components/feedback/ProgressSteps';
import { QuizSkeleton } from '@/components/feedback/Skeletons';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/feedback/Toast';
import { Quiz, QuizAttempt } from '@/types';

const STEPS = [
  { label: 'Selecting topics', durationMs: 800 },
  { label: 'Weighing the difficulty', durationMs: 1200 },
  { label: 'Writing the questions', durationMs: 1800 },
];

function QuizzesPageInner() {
  const searchParams = useSearchParams();
  const { state } = useAsync(() => documentsApi.list(), []);
  const [documentId, setDocumentId] = useState<string | null>(searchParams.get('doc'));
  const [generating, setGenerating] = useState(false);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const { push } = useToast();

  const documents = state.status === 'success' ? state.data : [];

  useEffect(() => {
    if (!documentId && documents.length > 0) {
      const firstReady = documents.find((d) => d.status === 'ready');
      if (firstReady) setDocumentId(firstReady.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documents]);

  const generate = async (config: QuizConfig) => {
    if (!documentId) return;
    setGenerating(true);
    setQuiz(null);
    setAttempt(null);
    try {
      const result = await quizzesApi.generate(documentId, config);
      setQuiz(result);
    } catch (err: any) {
      push({ tone: 'error', title: "Couldn't generate that quiz", description: err?.message });
    } finally {
      setGenerating(false);
    }
  };

  const submit = async (answers: { questionIndex: number; selected: number | number[] }[]) => {
    if (!quiz) return;
    setSubmitting(true);
    try {
      const result = await quizzesApi.submit(quiz.id, answers);
      setAttempt(result);
    } catch (err: any) {
      push({ tone: 'error', title: "Couldn't submit that quiz", description: err?.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-8">
        <div>
          <h1 className="font-serif text-2xl text-ink-900">Quizzes</h1>
          <p className="text-[13.5px] text-ink-500 mt-1.5">Test yourself on anything you've uploaded.</p>
        </div>
        <DocumentSelector documents={documents} value={documentId} onChange={setDocumentId} />
      </div>

      {documents.length === 0 && state.status === 'success' ? (
        <EmptyState
          icon={ListChecks}
          title="Your quiz history will appear here"
          description="Generate a quiz from any uploaded document to get started."
        />
      ) : (
        <>
          {!quiz && !generating && <QuizConfigForm onGenerate={generate} loading={generating} />}

          {generating && (
            <div className="rounded-lg border border-border bg-surface px-6 py-7">
              <p className="text-[13.5px] font-medium text-ink-900 mb-5">Preparing your quiz</p>
              <ProgressSteps steps={STEPS} done={!generating} />
              <div className="mt-6">
                <QuizSkeleton />
              </div>
            </div>
          )}

          {quiz && !attempt && <QuizRunner quiz={quiz} onSubmit={submit} submitting={submitting} />}

          {quiz && attempt && (
            <div className="space-y-4">
              <QuizResult attempt={attempt} quiz={quiz} />
              <Button
                variant="secondary"
                onClick={() => {
                  setQuiz(null);
                  setAttempt(null);
                }}
              >
                Generate another quiz
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function QuizzesPage() {
  return (
    <Suspense fallback={<div className="text-sm text-ink-500">Loading…</div>}>
      <QuizzesPageInner />
    </Suspense>
  );
}
