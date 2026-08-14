'use client';

import { KeyboardEvent, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { Textarea } from '@/components/ui/Input';

export function ChatInput({
  disabled,
  onSend,
  placeholder,
}: {
  disabled: boolean;
  onSend: (message: string) => void;
  placeholder?: string;
}) {
  const [value, setValue] = useState('');

  const submit = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className="flex items-end gap-2 border-t border-border bg-surface px-4 py-3.5">
      <Textarea
        rows={1}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder ?? 'Ask about this document…'}
        disabled={disabled}
        className="max-h-32 !border-transparent !bg-surface-muted focus:!border-accent"
      />
      <button
        onClick={submit}
        disabled={disabled || !value.trim()}
        aria-label="Send message"
        className="h-9 w-9 shrink-0 rounded-md bg-accent text-surface flex items-center justify-center hover:bg-accent-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        <ArrowUp className="h-4 w-4" strokeWidth={2} />
      </button>
    </div>
  );
}
