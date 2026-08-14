import { Loader2, AlertCircle } from 'lucide-react';
import { DocumentStatus } from '@/types';
import { cn } from '@/lib/utils/format';

const CONFIG: Record<DocumentStatus, { label: string; dot: string }> = {
  uploaded: { label: 'Queued', dot: 'bg-ink-300' },
  extracting: { label: 'Extracting text', dot: 'bg-accent' },
  chunking: { label: 'Analyzing structure', dot: 'bg-accent' },
  indexing: { label: 'Building index', dot: 'bg-accent' },
  ready: { label: 'Ready', dot: 'bg-sage' },
  failed: { label: 'Failed', dot: 'bg-danger' },
};

export function DocumentStatusBadge({ status }: { status: DocumentStatus }) {
  const { label, dot } = CONFIG[status];
  const spinning = status === 'extracting' || status === 'chunking' || status === 'indexing';
  const failed = status === 'failed';

  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] text-ink-500">
      {failed ? (
        <AlertCircle className="h-3 w-3 text-danger" />
      ) : spinning ? (
        <Loader2 className="h-3 w-3 animate-spin text-accent" />
      ) : (
        <span className={cn('h-1.5 w-1.5 rounded-full', dot)} />
      )}
      {label}
    </span>
  );
}
