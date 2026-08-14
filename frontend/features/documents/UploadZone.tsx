'use client';

import { useCallback, useRef, useState } from 'react';
import { FilePlus2, FileText, X } from 'lucide-react';
import { cn, formatBytes } from '@/lib/utils/format';
import { uploadWithProgress } from '@/lib/api/upload';
import { useToast } from '@/components/feedback/Toast';
import { StudyDocument } from '@/types';

const ACCEPTED_EXTENSIONS = ['.pdf', '.txt', '.md'];
const MAX_SIZE_BYTES = 25 * 1024 * 1024;

type UploadState =
  | { phase: 'empty' }
  | { phase: 'uploading'; file: File; percent: number; cancel: () => void }
  | { phase: 'error'; file: File; message: string };

export function UploadZone({ onUploaded }: { onUploaded: (doc: StudyDocument) => void }) {
  const [state, setState] = useState<UploadState>({ phase: 'empty' });
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { push } = useToast();

  const validate = (file: File): string | null => {
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!ACCEPTED_EXTENSIONS.includes(ext)) {
      return "That format isn't supported yet. Please use PDF, TXT, or Markdown.";
    }
    if (file.size > MAX_SIZE_BYTES) {
      return `This file is a little large. Keep it under ${formatBytes(MAX_SIZE_BYTES)}.`;
    }
    if (file.size === 0) {
      return 'This file appears to be empty.';
    }
    return null;
  };

  const startUpload = useCallback(
    (file: File) => {
      const error = validate(file);
      if (error) {
        setState({ phase: 'error', file, message: error });
        return;
      }

      const { promise, cancel } = uploadWithProgress(file, undefined, (percent) => {
        setState((prev) => (prev.phase === 'uploading' ? { ...prev, percent } : prev));
      });
      setState({ phase: 'uploading', file, percent: 0, cancel });

      promise
        .then((doc) => {
          setState({ phase: 'empty' });
          push({ tone: 'success', title: 'Added to your desk', description: `${file.name} is being prepared.` });
          onUploaded(doc);
        })
        .catch((err) => {
          if (err?.code === 'CANCELLED') {
            setState({ phase: 'empty' });
            return;
          }
          setState({ phase: 'error', file, message: err?.message ?? 'Something went wrong. Please try again.' });
        });
    },
    [onUploaded, push],
  );

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) startUpload(file);
  };

  return (
    <div className="mb-10">
      {state.phase === 'empty' && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
          className={cn(
            'flex items-center gap-4 rounded-lg border px-5 py-4 cursor-pointer transition-colors duration-150 ease-calm',
            dragActive ? 'border-accent bg-accent-subtle' : 'border-border bg-surface hover:border-border-strong hover:bg-surface-muted/40',
          )}
        >
          <div className="h-9 w-9 rounded-md bg-surface-muted flex items-center justify-center shrink-0">
            <FilePlus2 className="h-4 w-4 text-ink-500" strokeWidth={1.5} />
          </div>
          <div className="min-w-0">
            <p className="text-[13.5px] font-medium text-ink-900">Place your notes here</p>
            <p className="text-[12px] text-ink-500 mt-0.5">Or click to browse — PDF, TXT, or Markdown, up to 25 MB</p>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_EXTENSIONS.join(',')}
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) startUpload(file);
              e.target.value = '';
            }}
          />
        </div>
      )}

      {state.phase === 'uploading' && (
        <div className="rounded-lg border border-border bg-surface px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-md bg-accent-subtle flex items-center justify-center shrink-0">
              <FileText className="h-4 w-4 text-accent" strokeWidth={1.5} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13.5px] font-medium text-ink-900 truncate">{state.file.name}</p>
              <p className="text-[12px] text-ink-500">
                {formatBytes(state.file.size)} · Preparing {state.percent}%
              </p>
            </div>
            <button
              onClick={state.cancel}
              aria-label="Cancel upload"
              className="text-ink-400 hover:text-danger shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="h-1 w-full rounded-full bg-surface-muted overflow-hidden mt-3">
            <div
              className="h-full rounded-full bg-accent transition-all duration-150"
              style={{ width: `${state.percent}%` }}
            />
          </div>
        </div>
      )}

      {state.phase === 'error' && (
        <div className="rounded-lg border border-danger/30 bg-danger-subtle px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 rounded-md bg-surface flex items-center justify-center shrink-0">
              <FileText className="h-4 w-4 text-danger" strokeWidth={1.5} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13.5px] font-medium text-ink-900 truncate">{state.file.name}</p>
              <p className="text-[12.5px] text-danger mt-0.5">{state.message}</p>
            </div>
          </div>
          <button
            onClick={() => setState({ phase: 'empty' })}
            className="text-xs font-medium text-ink-600 hover:text-ink-900 underline underline-offset-2 mt-3"
          >
            Try a different file
          </button>
        </div>
      )}
    </div>
  );
}
