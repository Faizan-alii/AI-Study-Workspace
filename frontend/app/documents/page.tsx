'use client';

import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { documentsApi } from '@/lib/api/features';
import { UploadZone } from '@/features/documents/UploadZone';
import { DocumentCard } from '@/features/documents/DocumentCard';
import { SectionLabel } from '@/components/ui/Card';
import { EmptyState } from '@/components/feedback/EmptyState';
import { useToast } from '@/components/feedback/Toast';
import { StudyDocument } from '@/types';

export default function DocumentsPage() {
  const { state, refetch } = useAsync(() => documentsApi.list(), []);
  const [optimistic, setOptimistic] = useState<StudyDocument[]>([]);
  const { push } = useToast();

  const handleUploaded = (doc: StudyDocument) => {
    setOptimistic((prev) => [doc, ...prev]);
  };

  const handleDelete = async (id: string) => {
    try {
      await documentsApi.remove(id);
      setOptimistic((prev) => prev.filter((d) => d.id !== id));
      refetch();
      push({ tone: 'success', title: 'Removed from your desk' });
    } catch {
      push({ tone: 'error', title: "Couldn't remove that document", description: 'Please try again.' });
    }
  };

  const documents =
    state.status === 'success'
      ? [...optimistic.filter((o) => !state.data.some((d) => d.id === o.id)), ...state.data]
      : optimistic;

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-serif text-2xl text-ink-900">My Documents</h1>
        <p className="text-[13.5px] text-ink-500 mt-1.5">Your notes, gathered in one quiet place.</p>
      </div>

      <UploadZone onUploaded={handleUploaded} />

      {documents.length === 0 && state.status === 'success' && (
        <EmptyState
          icon={BookOpen}
          title="Your library is waiting for its first chapter"
          description="Upload your first set of notes and turn them into an interactive study system."
        />
      )}

      {state.status === 'error' && (
        <p className="text-sm text-danger">{state.message}</p>
      )}

      {documents.length > 0 && (
        <div>
          <SectionLabel>Your library ({documents.length})</SectionLabel>
          <div className="rounded-lg border border-border bg-surface divide-y divide-border">
            {documents.map((doc) => (
              <DocumentCard key={doc.id} document={doc} onDelete={handleDelete} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
