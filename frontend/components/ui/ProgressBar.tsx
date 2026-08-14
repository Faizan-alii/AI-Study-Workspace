import { cn } from '@/lib/utils/format';

export function ProgressBar({
  value,
  className,
  tone = 'accent',
}: {
  value: number;
  className?: string;
  tone?: 'accent' | 'positive' | 'warning';
}) {
  const toneClass = { accent: 'bg-accent', positive: 'bg-positive', warning: 'bg-warning' }[tone];
  return (
    <div className={cn('h-1.5 w-full rounded-full bg-surface-muted overflow-hidden', className)}>
      <div
        className={cn('h-full rounded-full transition-all duration-500', toneClass)}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}
