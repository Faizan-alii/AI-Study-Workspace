'use client';

import { TrendingUp } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { progressApi } from '@/lib/api/features';
import { AccuracyTrendChart } from '@/features/progress/AccuracyTrendChart';
import { SectionLabel } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { DashboardSkeleton } from '@/components/feedback/Skeletons';
import { EmptyState } from '@/components/feedback/EmptyState';
import { formatRelativeTime } from '@/lib/utils/format';

export default function ProgressPage() {
  const { state } = useAsync(() => progressApi.summary(), []);

  if (state.status === 'error') {
    return <p className="text-sm text-danger">{state.message}</p>;
  }
  if (state.status !== 'success') return <DashboardSkeleton />;

  const progress = state.data;
  const hasActivity = progress.quizzesCompleted > 0 || progress.flashcardsReviewed > 0 || progress.documentsProcessed > 0;

  if (!hasActivity) {
    return (
      <EmptyState
        icon={TrendingUp}
        title="Your progress will show up here"
        description="Upload a document and start studying — insights will appear once you have some activity."
      />
    );
  }

  const metrics = [
    { label: 'Documents', value: progress.documentsProcessed },
    { label: 'Quizzes taken', value: progress.quizzesCompleted },
    { label: 'Accuracy', value: `${progress.averageAccuracy}%` },
    { label: 'Cards reviewed', value: progress.flashcardsReviewed },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-serif text-2xl text-ink-900">Progress</h1>
        <p className="text-[13.5px] text-ink-500 mt-1.5">Your study activity, and where to focus next.</p>
      </div>

      <div className="mb-10 rounded-lg border border-border bg-surface">
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-border">
          {metrics.map((m) => (
            <div key={m.label} className="px-5 py-4">
              <p className="stat-figure text-xl text-ink-900">{m.value}</p>
              <p className="text-[12px] text-ink-500 mt-0.5">{m.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mb-10">
        <SectionLabel>Accuracy over time</SectionLabel>
        <div className="rounded-lg border border-border bg-surface px-6 py-5">
          <AccuracyTrendChart data={progress.accuracyTrend} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 mb-10">
        <div>
          <SectionLabel>Strong topics</SectionLabel>
          {progress.strongTopics.length === 0 ? (
            <p className="text-[12.5px] text-ink-400">Not enough data yet.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {progress.strongTopics.map((t) => (
                <Badge key={t} tone="positive">
                  {t}
                </Badge>
              ))}
            </div>
          )}
        </div>
        <div>
          <SectionLabel>Needs review</SectionLabel>
          {progress.weakTopics.length === 0 ? (
            <p className="text-[12.5px] text-ink-400">Not enough data yet.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {progress.weakTopics.map((t) => (
                <Badge key={t} tone="warning">
                  {t}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </div>

      <div>
        <SectionLabel>Recent activity</SectionLabel>
        <div className="rounded-lg border border-border bg-surface divide-y divide-border">
          {progress.recentActivity.length === 0 && <p className="text-[12.5px] text-ink-400 px-5 py-4">No activity yet.</p>}
          {progress.recentActivity.map((item, i) => (
            <div key={i} className="flex items-center justify-between px-5 py-3">
              <div>
                <p className="text-[13px] text-ink-800">{item.label}</p>
                {item.detail && <p className="stat-figure text-[11.5px] text-ink-400 mt-0.5">{item.detail}</p>}
              </div>
              <span className="text-[11.5px] text-ink-400 shrink-0">{formatRelativeTime(item.at)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
