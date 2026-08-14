import { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils/format';

type Tone = 'neutral' | 'accent' | 'positive' | 'warning' | 'danger' | 'terracotta';

const toneClasses: Record<Tone, string> = {
  neutral: 'bg-surface-muted text-ink-600',
  accent: 'bg-accent-subtle text-accent-text',
  positive: 'bg-positive-subtle text-positive',
  warning: 'bg-warning-subtle text-warning',
  danger: 'bg-danger-subtle text-danger',
  terracotta: 'bg-terracotta-subtle text-terracotta-text',
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
}

export function Badge({ className, tone = 'neutral', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium',
        toneClasses[tone],
        className,
      )}
      {...props}
    />
  );
}
