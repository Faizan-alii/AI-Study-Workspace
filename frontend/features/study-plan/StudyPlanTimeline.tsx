import { BookOpen, RefreshCw, ListChecks, Coffee } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { StudyPlanDay } from '@/types';
import { formatDate } from '@/lib/utils/format';

const TASK_ICON = { learn: BookOpen, revision: RefreshCw, quiz: ListChecks, rest: Coffee };
const PRIORITY_TONE = { high: 'danger', medium: 'warning', low: 'neutral' } as const;

export function StudyPlanTimeline({ days }: { days: StudyPlanDay[] }) {
  return (
    <div className="rounded-lg border border-border bg-surface divide-y divide-border">
      {days.map((day) => (
        <div key={day.date} className="px-6 py-5">
          <div className="flex items-baseline justify-between mb-3.5">
            <p className="font-serif text-[16px] text-ink-900">{day.label}</p>
            <span className="stat-figure text-[11.5px] text-ink-400">{formatDate(day.date)}</span>
          </div>
          <div className="space-y-2">
            {day.tasks.map((task, i) => {
              const Icon = TASK_ICON[task.type];
              return (
                <div key={i} className="flex items-center gap-3 py-1.5">
                  <Icon className="h-3.5 w-3.5 text-ink-400 shrink-0" strokeWidth={1.5} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] text-ink-800 truncate">{task.title}</p>
                    <p className="text-[11.5px] text-ink-400">{task.topic}</p>
                  </div>
                  <span className="stat-figure text-[11.5px] text-ink-400 shrink-0">{task.durationMinutes}min</span>
                  <Badge tone={PRIORITY_TONE[task.priority]} className="shrink-0">
                    {task.priority}
                  </Badge>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
