import { SectionLabel } from '@/components/ui/Card';

export function StudyMetrics({
  documentsProcessed,
  quizzesCompleted,
  averageAccuracy,
  flashcardsReviewed,
}: {
  documentsProcessed: number;
  quizzesCompleted: number;
  averageAccuracy: number;
  flashcardsReviewed: number;
}) {
  const metrics = [
    { label: 'Documents', value: documentsProcessed },
    { label: 'Quizzes taken', value: quizzesCompleted },
    { label: 'Accuracy', value: `${averageAccuracy}%` },
    { label: 'Cards reviewed', value: flashcardsReviewed },
  ];

  return (
    <div className="mb-10">
      <SectionLabel>Study progress</SectionLabel>
      <div className="rounded-lg border border-border bg-surface">
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-border">
          {metrics.map((m) => (
            <div key={m.label} className="px-5 py-4">
              <p className="stat-figure text-xl text-ink-900">{m.value}</p>
              <p className="text-[12px] text-ink-500 mt-0.5">{m.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
