'use client';

import { Select } from '@/components/ui/Input';
import { StudyDocument } from '@/types';

export function DocumentSelector({
  documents,
  value,
  onChange,
}: {
  documents: StudyDocument[];
  value: string | null;
  onChange: (id: string) => void;
}) {
  const readyDocs = documents.filter((d) => d.status === 'ready');

  return (
    <Select
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      className="max-w-xs !h-8 !text-[12.5px] !border-transparent !bg-surface-muted focus:!border-accent"
    >
      <option value="" disabled>
        {readyDocs.length === 0 ? 'No documents ready yet' : 'Select a document'}
      </option>
      {readyDocs.map((doc) => (
        <option key={doc.id} value={doc.id}>
          {doc.title}
        </option>
      ))}
    </Select>
  );
}
