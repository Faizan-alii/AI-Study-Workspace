'use client';

import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils/format';

interface Step {
  label: string;
  /** approx ms this step should visually occupy before advancing */
  durationMs: number;
}

/**
 * Shows a sequence of "✓ done / ● in progress" steps that advance on a
 * timer, independent of when the real request resolves. This masks
 * network/AI latency with meaningful progress instead of a bare spinner.
 * Call `complete` (via the `done` prop) once the real work finishes; the
 * component immediately jumps to a fully-checked state.
 */
export function ProgressSteps({ steps, done }: { steps: Step[]; done: boolean }) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (done) {
      setActiveIndex(steps.length);
      return;
    }
    if (activeIndex >= steps.length - 1) return;
    const timer = setTimeout(() => setActiveIndex((i) => i + 1), steps[activeIndex].durationMs);
    return () => clearTimeout(timer);
  }, [activeIndex, done, steps]);

  return (
    <div className="space-y-3">
      {steps.map((step, i) => {
        const isDone = i < activeIndex || done;
        const isActive = i === activeIndex && !done;
        return (
          <div key={step.label} className="flex items-center gap-2.5 text-[13.5px]">
            <span
              className={cn(
                'flex h-4 w-4 items-center justify-center rounded-full shrink-0',
                isDone ? 'bg-sage text-surface' : 'bg-surface-muted',
              )}
            >
              {isDone ? (
                <Check className="h-2.5 w-2.5" strokeWidth={3} />
              ) : isActive ? (
                <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
              ) : null}
            </span>
            <span className={cn(isDone ? 'text-ink-500' : isActive ? 'text-ink-900 font-medium' : 'text-ink-400')}>
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
