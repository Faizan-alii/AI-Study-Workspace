import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { SectionLabel } from '@/components/ui/Card';
import { RecommendedAction } from '@/types';

const LINKS = {
  quiz: (a: RecommendedAction) => `/quizzes${a.documentId ? `?doc=${a.documentId}` : ''}`,
  flashcards: () => '/flashcards',
  'study-plan': () => '/study-plan',
  upload: () => '/documents',
};

export function RecommendedActions({ actions }: { actions: RecommendedAction[] }) {
  if (actions.length === 0) return null;

  return (
    <div>
      <SectionLabel>Where to go next</SectionLabel>
      <div className="rounded-lg border border-border bg-surface divide-y divide-border">
        {actions.map((action, i) => {
          const href = LINKS[action.actionType](action);
          return (
            <Link
              key={i}
              href={href}
              className="group hover-lift press-feedback flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-surface-muted/60 transition-colors duration-150"
            >
              <div className="min-w-0">
                <p className="text-[13.5px] font-medium text-ink-900 truncate">{action.title}</p>
                <p className="text-[12.5px] text-ink-500 truncate mt-0.5">{action.reason}</p>
              </div>
              <ArrowUpRight className="h-3.5 w-3.5 text-ink-300 group-hover:text-terracotta shrink-0 transition-colors" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
