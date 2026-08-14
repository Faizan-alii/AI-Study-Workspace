'use client';

import Link from 'next/link';
import { FileText, Trash2, MessageSquare, ListChecks, AlertCircle } from 'lucide-react';
import { useDocumentStatus } from '@/hooks/useDocumentStatus';
import { DocumentStatusBadge } from './DocumentStatusBadge';
import { StudyDocument } from '@/types';
import { formatBytes, formatRelativeTime } from '@/lib/utils/format';

export function DocumentCard({ document, onDelete }: { document: StudyDocument; onDelete: (id: string) => void }) {
  const doc = useDocumentStatus(document);
  const isReady = doc.status === 'ready';
  const isFailed = doc.status === 'failed';

  return (
    <div className="group hover-lift flex items-start gap-4 px-5 py-4 hover:bg-surface-muted/40 transition-colors duration-150">
      <div className="h-9 w-9 rounded-md bg-surface-muted flex items-center justify-center shrink-0 mt-0.5">
        <FileText className="h-4 w-4 text-ink-500" strokeWidth={1.5} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[14px] font-medium text-ink-900 truncate" title={doc.title}>
            {doc.title}
          </p>
          <button
            onClick={() => onDelete(doc.id)}
            aria-label={`Delete ${doc.title}`}
            className="opacity-0 group-hover:opacity-100 text-ink-300 hover:text-danger shrink-0 transition-opacity"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <p className="stat-figure text-[12px] text-ink-400 mt-0.5">
          {formatBytes(doc.sizeBytes)} · {formatRelativeTime(doc.createdAt)}
          {doc.pageCount ? ` · ${doc.pageCount}p` : ''}
          {doc.wordCount ? ` · ${doc.wordCount.toLocaleString()}w` : ''}
        </p>

        <div className="flex items-center justify-between mt-2">
          <DocumentStatusBadge status={doc.status} />
          {isReady && (
            <div className="flex items-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
              <Link
                href={`/chat?doc=${doc.id}`}
                className="inline-flex items-center gap-1 text-[12px] text-ink-500 hover:text-accent-text"
              >
                <MessageSquare className="h-3 w-3" />
                Ask
              </Link>
              <Link
                href={`/quizzes?doc=${doc.id}`}
                className="inline-flex items-center gap-1 text-[12px] text-ink-500 hover:text-accent-text"
              >
                <ListChecks className="h-3 w-3" />
                Quiz
              </Link>
            </div>
          )}
        </div>

        {isFailed && doc.error && (
          <div className="mt-2 flex items-start gap-1.5 text-[12px] text-danger">
            <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <span>{doc.error}</span>
          </div>
        )}
        {!isReady && !isFailed && doc.statusMessage && (
          <p className="mt-1.5 text-[12px] text-ink-400">{doc.statusMessage}</p>
        )}
      </div>
    </div>
  );
}
