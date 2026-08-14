'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Layers, Sparkles, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { documentsApi, flashcardsApi } from '@/lib/api/features';
import { DocumentSelector } from '@/features/chat/DocumentSelector';
import { FlashcardView } from '@/features/flashcards/FlashcardView';
import { Button } from '@/components/ui/Button';
import { Label, Input } from '@/components/ui/Input';
import { ProgressSteps } from '@/components/feedback/ProgressSteps';
import { FlashcardSkeleton } from '@/components/feedback/Skeletons';
import { EmptyState } from '@/components/feedback/EmptyState';
import { useToast } from '@/components/feedback/Toast';
import { cn } from '@/lib/utils/format';
import { FlashcardSet } from '@/types';

const STEPS = [
  { label: 'Reading your document', durationMs: 800 },
  { label: 'Pulling out key concepts', durationMs: 1300 },
  { label: 'Writing the cards', durationMs: 1500 },
];

const COUNT_OPTIONS = [5, 10, 15, 20, 30];

function CountChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-sm px-3 py-1.5 text-[12.5px] font-medium transition-colors border',
        active
          ? 'bg-accent-subtle text-accent-text border-accent/30'
          : 'bg-surface text-ink-500 border-border hover:border-border-strong hover:text-ink-800',
      )}
    >
      {children}
    </button>
  );
}

function FlashcardsPageInner() {
  const searchParams = useSearchParams();
  const { state } = useAsync(() => documentsApi.list(), []);
  const [documentId, setDocumentId] = useState<string | null>(searchParams.get('doc'));
  const [count, setCount] = useState(10);
  const [topic, setTopic] = useState('');
  const [generating, setGenerating] = useState(false);
  const [set, setSet] = useState<FlashcardSet | null>(null);
  const [index, setIndex] = useState(0);
  const { push } = useToast();

  const documents = state.status === 'success' ? state.data : [];

  useEffect(() => {
    if (!documentId && documents.length > 0) {
      const firstReady = documents.find((d) => d.status === 'ready');
      if (firstReady) setDocumentId(firstReady.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documents]);

  const generate = async () => {
    if (!documentId) return;
    setGenerating(true);
    setSet(null);
    setIndex(0);
    try {
      const result = await flashcardsApi.generate(documentId, { count, topic: topic.trim() || undefined });
      setSet(result);
    } catch (err: any) {
      push({ tone: 'error', title: "Couldn't generate flashcards", description: err?.message });
    } finally {
      setGenerating(false);
    }
  };

  const review = async (result: 'known' | 'review') => {
    if (!set) return;
    const card = set.cards[index];
    try {
      const updated = await flashcardsApi.review(set.id, card.id, result);
      setSet(updated);
    } catch {
      push({ tone: 'error', title: "Couldn't save that review" });
    }
    if (index < set.cards.length - 1) setIndex((i) => i + 1);
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-8">
        <div>
          <h1 className="font-serif text-2xl text-ink-900">Flashcards</h1>
          <p className="text-[13.5px] text-ink-500 mt-1.5">Turn your notes into a deck when you're ready.</p>
        </div>
        <DocumentSelector documents={documents} value={documentId} onChange={setDocumentId} />
      </div>

      {documents.length === 0 && state.status === 'success' ? (
        <EmptyState icon={Layers} title="No cards yet" description="Generate flashcards from any uploaded document." />
      ) : (
        <>
          {!set && !generating && (
            <div className="rounded-lg border border-border bg-surface px-6 py-6 space-y-5">
              <div>
                <Label>Number of cards</Label>
                <div className="flex gap-2">
                  {COUNT_OPTIONS.map((n) => (
                    <CountChip key={n} active={count === n} onClick={() => setCount(n)}>
                      {n}
                    </CountChip>
                  ))}
                </div>
              </div>
              <div className="max-w-sm">
                <Label>Focus topic (optional)</Label>
                <Input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Scheduling algorithms" />
              </div>
              <Button onClick={generate} disabled={!documentId}>
                <Sparkles className="h-3.5 w-3.5" />
                Generate flashcards
              </Button>
            </div>
          )}

          {generating && (
            <div className="rounded-lg border border-border bg-surface px-6 py-6">
              <ProgressSteps steps={STEPS} done={!generating} />
              <div className="mt-6">
                <FlashcardSkeleton />
              </div>
            </div>
          )}

          {set && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="stat-figure text-[12px] text-ink-400">
                  Card {index + 1} of {set.cards.length}
                </span>
                <button
                  onClick={() => setSet(null)}
                  className="text-[12.5px] text-ink-500 hover:text-ink-900 underline underline-offset-2"
                >
                  New deck
                </button>
              </div>

              <FlashcardView card={set.cards[index]} onReview={review} />

              <div className="flex items-center justify-between">
                <Button variant="ghost" size="sm" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0}>
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Previous
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIndex((i) => Math.min(set.cards.length - 1, i + 1))}
                  disabled={index === set.cards.length - 1}
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function FlashcardsPage() {
  return (
    <Suspense fallback={<div className="text-sm text-ink-500">Loading…</div>}>
      <FlashcardsPageInner />
    </Suspense>
  );
}
