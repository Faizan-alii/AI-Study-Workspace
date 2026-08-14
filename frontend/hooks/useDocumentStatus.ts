'use client';

import { useEffect, useState } from 'react';
import { documentsApi } from '@/lib/api/features';
import { StudyDocument } from '@/types';

/**
 * Subscribes to the backend's SSE status stream for a single document so
 * upload/processing progress ("Extracting… / Chunking… / Indexing… / Ready")
 * updates live without a client-side polling loop.
 */
export function useDocumentStatus(initial: StudyDocument) {
  const [doc, setDoc] = useState<StudyDocument>(initial);

  useEffect(() => {
    setDoc(initial);
    if (initial.status === 'ready' || initial.status === 'failed') return;

    const source = new EventSource(documentsApi.statusStreamUrl(initial.id));
    source.onmessage = (event) => {
      try {
        const updated: StudyDocument = JSON.parse(event.data);
        setDoc(updated);
        if (updated.status === 'ready' || updated.status === 'failed') {
          source.close();
        }
      } catch {
        // ignore malformed frame
      }
    };
    source.onerror = () => {
      source.close();
    };
    return () => source.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial.id]);

  return doc;
}
