import { cn } from '@/lib/utils/format';
import { SummaryMode } from '@/types';

const MODES: { value: SummaryMode; label: string }[] = [
  { value: 'quick', label: 'Quick' },
  { value: 'detailed', label: 'Detailed' },
  { value: 'exam', label: 'Exam-focused' },
];

export function SummaryModeTabs({ value, onChange }: { value: SummaryMode; onChange: (mode: SummaryMode) => void }) {
  return (
    <div className="flex items-center gap-5 border-b border-border">
      {MODES.map((mode) => (
        <button
          key={mode.value}
          onClick={() => onChange(mode.value)}
          className={cn(
            'relative pb-2.5 text-[13px] transition-colors',
            value === mode.value ? 'text-ink-900 font-medium' : 'text-ink-400 hover:text-ink-700',
          )}
        >
          {mode.label}
          {value === mode.value && (
            <span className="absolute left-0 right-0 -bottom-px h-[2px] bg-terracotta rounded-full" />
          )}
        </button>
      ))}
    </div>
  );
}
