import { FileText } from 'lucide-react';
import { ChatMessage } from '@/types';
import { cn } from '@/lib/utils/format';
import { MarkdownLite } from '@/components/ui/MarkdownLite';

export function ChatMessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user';

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[75%]">
          <p className="text-[11px] font-medium text-ink-400 uppercase tracking-[0.08em] mb-1 text-right">You</p>
          <p className="text-[13.5px] text-ink-800 leading-relaxed text-right whitespace-pre-wrap">
            {message.content}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[85%]">
      <div className="border-l-2 border-terracotta/50 pl-4">
        <p className="text-[11px] font-medium text-ink-400 uppercase tracking-[0.08em] mb-1.5">Tutor</p>
        {message.content ? (
          <div className="[&>*:first-child]:mt-0">
            <MarkdownLite content={message.content} />
          </div>
        ) : null}
        {message.isStreaming && (
          <span className="inline-block w-1.5 h-3.5 bg-ink-300 ml-0.5 animate-pulse align-middle" />
        )}
      </div>

      {message.error && <p className="text-[12.5px] text-danger mt-1.5 pl-4">{message.error}</p>}

      {message.sources && message.sources.length > 0 && (
        <div className="mt-2.5 pl-4 flex flex-wrap gap-1.5">
          {message.sources.map((source, i) => (
            <span
              key={i}
              className={cn(
                'inline-flex items-center gap-1 rounded-sm bg-surface-muted px-2 py-1 text-[11px] text-ink-500',
              )}
              title={source.heading ?? undefined}
            >
              <FileText className="h-2.5 w-2.5" />
              {source.document} · p.{source.approxPage}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
