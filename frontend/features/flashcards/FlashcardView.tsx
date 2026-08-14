'use client';

import { useState } from 'react';
import { Check, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils/format';
import { Flashcard } from '@/types';

export function FlashcardView({
  card,
  onReview,
}: {
  card: Flashcard;
  onReview: (result: 'known' | 'review') => void;
}) {
  const [flipped, setFlipped] = useState(false);

  return (
    <div className="space-y-5">
      <div
        role="button"
        tabIndex={0}
        onClick={() => setFlipped((f) => !f)}
        onKeyDown={(e) => e.key === 'Enter' && setFlipped((f) => !f)}
        aria-label={flipped ? 'Showing answer, press to flip back' : 'Showing question, press to flip'}
        className="flip-card h-64 sm:h-72 w-full cursor-pointer select-none"
      >
        <div className={cn('flip-card-inner relative h-full w-full', flipped && 'is-flipped')}>
          {/* Front */}
          <div className="flip-card-face absolute inset-0 rounded-xl border border-border bg-surface paper-grain shadow-paper flex flex-col items-center justify-center px-8 text-center">
            <span className="absolute top-4 left-5 text-[10.5px] font-medium text-ink-400 uppercase tracking-[0.08em]">
              {card.topic}
            </span>
            <p className="text-[11px] font-medium text-ink-400 uppercase tracking-[0.08em] mb-4">Question</p>
            <p className="font-serif text-[19px] leading-snug text-ink-900 max-w-md">{card.front}</p>
            <p className="absolute bottom-4 text-[11px] text-ink-400">Tap to reveal answer</p>
          </div>

          {/* Back */}
          <div className="flip-card-face flip-card-back absolute inset-0 rounded-xl border border-accent/25 bg-accent-subtle paper-grain shadow-paper flex flex-col items-center justify-center px-8 text-center">
            <p className="text-[11px] font-medium text-accent-text/70 uppercase tracking-[0.08em] mb-4">Answer</p>
            <p className="text-[15.5px] leading-relaxed text-ink-800 max-w-md">{card.back}</p>
            <p className="absolute bottom-4 text-[11px] text-accent-text/60">Tap to flip back</p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-3">
        <button
          onClick={() => onReview('review')}
          className="inline-flex items-center gap-1.5 rounded-md border border-warning/25 bg-warning-subtle px-4 py-2 text-[12.5px] font-medium text-warning hover:bg-warning/15 transition-colors"
        >
          <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
          Needs review
        </button>
        <button
          onClick={() => onReview('known')}
          className="inline-flex items-center gap-1.5 rounded-md border border-sage/30 bg-sage-subtle px-4 py-2 text-[12.5px] font-medium text-sage-text hover:bg-sage/15 transition-colors"
        >
          <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
          Known
        </button>
      </div>
    </div>
  );
}
