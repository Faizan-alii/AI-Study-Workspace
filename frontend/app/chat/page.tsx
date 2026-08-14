'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { MessageSquare } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { useChatStream } from '@/hooks/useChatStream';
import { documentsApi } from '@/lib/api/features';
import { DocumentSelector } from '@/features/chat/DocumentSelector';
import { ChatMessageBubble } from '@/features/chat/ChatMessageBubble';
import { ChatInput } from '@/features/chat/ChatInput';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ChatMessageSkeleton } from '@/components/feedback/Skeletons';

function ChatPageInner() {
  const searchParams = useSearchParams();
  const initialDoc = searchParams.get('doc');
  const { state } = useAsync(() => documentsApi.list(), []);
  const [documentId, setDocumentId] = useState<string | null>(initialDoc);
  const { messages, send, sending } = useChatStream(documentId);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!documentId && state.status === 'success' && state.data.length > 0) {
      const firstReady = state.data.find((d) => d.status === 'ready');
      if (firstReady) setDocumentId(firstReady.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const documents = state.status === 'success' ? state.data : [];
  const selectedDoc = documents.find((d) => d.id === documentId);

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] md:h-[calc(100vh-9rem)] -mx-5 -my-8 md:mx-0 md:my-0">
      <div className="flex items-center justify-between gap-3 border-b border-border bg-surface px-5 py-4 md:rounded-t-lg md:border">
        <div className="min-w-0">
          <h1 className="font-serif text-[17px] text-ink-900">A study conversation</h1>
          <p className="text-[12px] text-ink-500 truncate mt-0.5">
            {selectedDoc ? selectedDoc.title : 'Select a document to begin'}
          </p>
        </div>
        <DocumentSelector documents={documents} value={documentId} onChange={setDocumentId} />
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto scrollbar-thin px-5 py-6 md:border-x md:border-border bg-canvas space-y-6">
        {!documentId && documents.length === 0 && state.status === 'success' && (
          <EmptyState
            icon={MessageSquare}
            title="Nothing to discuss yet"
            description="Upload a document first, then come back to ask questions about it."
          />
        )}

        {documentId && messages.length === 0 && (
          <EmptyState
            icon={MessageSquare}
            title="Ask anything about this document"
            description='Try: "Summarize the key points" or "Explain this in simple terms."'
          />
        )}

        {messages.map((m) => (
          <ChatMessageBubble key={m.id} message={m} />
        ))}

        {sending && messages[messages.length - 1]?.content === '' && <ChatMessageSkeleton />}
      </div>

      <div className="md:rounded-b-lg md:border md:border-t-0 md:border-border">
        <ChatInput
          disabled={!documentId || sending}
          onSend={send}
          placeholder={documentId ? undefined : 'Select a document first…'}
        />
      </div>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<div className="text-sm text-ink-500">Loading…</div>}>
      <ChatPageInner />
    </Suspense>
  );
}
