'use client';

import { useCallback, useState } from 'react';
import { streamChatAnswer } from '@/lib/streaming/sse';
import { api } from '@/lib/api/client';
import { ChatMessage, ChatSource } from '@/types';

function makeId() {
  return Math.random().toString(36).slice(2);
}

export function useChatStream(documentId: string | null) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sending, setSending] = useState(false);

  const send = useCallback(
    async (content: string) => {
      if (!documentId) return;

      const userMessage: ChatMessage = { id: makeId(), role: 'user', content };
      const assistantId = makeId();
      const assistantMessage: ChatMessage = { id: assistantId, role: 'assistant', content: '', isStreaming: true };

      setMessages((prev) => [...prev, userMessage, assistantMessage]);
      setSending(true);

      const updateAssistant = (patch: Partial<ChatMessage>) => {
        setMessages((prev) => prev.map((m) => (m.id === assistantId ? { ...m, ...patch } : m)));
      };

      try {
        for await (const frame of streamChatAnswer(api.base, documentId, content)) {
          if (frame.event === 'token') {
            const text = (frame.data as { text: string }).text;
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, content: m.content + text } : m)),
            );
          } else if (frame.event === 'sources') {
            updateAssistant({ sources: frame.data as ChatSource[] });
          } else if (frame.event === 'error') {
            updateAssistant({ error: (frame.data as { message: string }).message, isStreaming: false });
          } else if (frame.event === 'done') {
            updateAssistant({ isStreaming: false });
          }
        }
      } catch (err: any) {
        updateAssistant({
          isStreaming: false,
          error: err?.message ?? "We couldn't reach the AI assistant. Please try again.",
        });
      } finally {
        updateAssistant({ isStreaming: false });
        setSending(false);
      }
    },
    [documentId],
  );

  const reset = useCallback(() => setMessages([]), []);

  return { messages, send, sending, reset };
}
