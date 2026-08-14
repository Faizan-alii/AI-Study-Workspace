'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { FileText, Sparkles } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { documentsApi, summariesApi } from '@/lib/api/features';
import { DocumentSelector } from '@/features/chat/DocumentSelector';
import { SummaryModeTabs } from '@/features/summaries/SummaryModeTabs';
import { Button } from '@/components/ui/Button';
import { ProgressSteps } from '@/components/feedback/ProgressSteps';
import { SummarySkeleton } from '@/components/feedback/Skeletons';
import { EmptyState } from '@/components/feedback/EmptyState';
import { MarkdownLite } from '@/components/ui/MarkdownLite';
import { useToast } from '@/components/feedback/Toast';
import { SummaryMode, Summary } from '@/types';

const STEPS = [
  { label: 'Reading your document', durationMs: 900 },
  { label: 'Identifying the important ideas', durationMs: 1400 },
  { label: 'Writing the summary', durationMs: 1600 },
];

function SummariesPageInner() {
  const searchParams = useSearchParams();
  const { state } = useAsync(() => documentsApi.list(), []);
  const [documentId, setDocumentId] = useState<string | null>(searchParams.get('doc'));
  const [mode, setMode] = useState<SummaryMode>('quick');
  const [generating, setGenerating] = useState(false);
  const [summary, setSummary] = useState<Summary | null>(null);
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
    setSummary(null);
    try {
      const result = await summariesApi.generate(documentId, mode);
      setSummary(result);
    } catch (err: any) {
      push({ tone: 'error', title: "Couldn't generate that summary", description: err?.message });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-8">
        <div>
          <h1 className="font-serif text-2xl text-ink-900">Summaries</h1>
          <p className="text-[13.5px] text-ink-500 mt-1.5">Turn a document into a clear, structured overview.</p>
        </div>
        <DocumentSelector documents={documents} value={documentId} onChange={setDocumentId} />
      </div>

      {documents.length === 0 && state.status === 'success' ? (
        <EmptyState
          icon={FileText}
          title="Nothing to summarize yet"
          description="Upload a document first, then come back here to generate a summary."
        />
      ) : (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <SummaryModeTabs value={mode} onChange={setMode} />
            <Button onClick={generate} disabled={!documentId || generating} loading={generating} size="sm">
              <Sparkles className="h-3.5 w-3.5" />
              Generate
            </Button>
          </div>

          {generating && (
            <div className="rounded-lg border border-border bg-surface px-6 py-6">
              <ProgressSteps steps={STEPS} done={!generating} />
              <div className="mt-6">
                <SummarySkeleton />
              </div>
            </div>
          )}

          {!generating && summary && (
            <div className="rounded-lg border border-border bg-surface px-6 py-6 sm:px-8 sm:py-8">
              <div className="prose-reading">
                <MarkdownLite content={summary.content} />
              </div>
            </div>
          )}

          {!generating && !summary && (
            <EmptyState
              icon={Sparkles}
              title="No summary yet"
              description="Choose a style above and generate one from your document."
            />
          )}
        </>
      )}
    </div>
  );
}

export default function SummariesPage() {
  return (
    <Suspense fallback={<div className="text-sm text-ink-500">Loading…</div>}>
      <SummariesPageInner />
    </Suspense>
  );
}
