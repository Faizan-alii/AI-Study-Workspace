import { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils/format';

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('rounded-lg border border-border bg-surface shadow-paper', className)}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('px-5 pt-5', className)} {...props} />;
}

export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('px-5 pb-5', className)} {...props} />;
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn('text-[13px] font-semibold text-ink-800 tracking-wide', className)} {...props} />;
}

/** A thin horizontal rule used instead of a card border to separate content
 * zones — part of moving away from "every element is a card". */
export function Divider({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div role="separator" className={cn('h-px w-full bg-border', className)} {...props} />;
}

/** Small uppercase-tracking eyebrow label for section headers, used above
 * open (non-card) content zones. */
export function SectionLabel({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn('text-[11px] font-medium text-ink-400 uppercase tracking-[0.08em] mb-3', className)}
      {...props}
    />
  );
}
