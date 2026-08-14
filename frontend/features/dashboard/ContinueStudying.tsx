import Link from 'next/link';
import { ArrowRight, FileText } from 'lucide-react';
import { formatRelativeTime } from '@/lib/utils/format';
import { StudyDocument } from '@/types';

export function ContinueStudying({ document }: { document: StudyDocument | null }) {
  if (!document) return null;

  return (
    <Link
      href={`/chat?doc=${document.id}`}
      className="group relative hover-lift flex items-center gap-5 rounded-xl border border-border bg-surface-elevated paper-grain px-6 py-6 shadow-paper hover:shadow-lift hover:border-border-strong mb-10"
    >
      <span className="absolute left-0 top-6 bottom-6 w-[3px] rounded-full bg-terracotta/80" aria-hidden />
      <div className="h-11 w-11 rounded-md bg-surface-muted flex items-center justify-center shrink-0">
        <FileText className="h-5 w-5 text-ink-500" strokeWidth={1.5} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[11px] font-medium text-ink-400 uppercase tracking-[0.08em] mb-1">Continue studying</p>
        <p className="font-serif text-[19px] text-ink-900 truncate">{document.title}</p>
        <p className="text-[12.5px] text-ink-500 mt-0.5">Last opened {formatRelativeTime(document.updatedAt)}</p>
      </div>
      <span className="hidden sm:flex items-center gap-1.5 text-[13px] font-medium text-accent-text shrink-0">
        Resume
        <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform duration-150" />
      </span>
    </Link>
  );
}
