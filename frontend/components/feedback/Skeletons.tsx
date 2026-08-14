export function DocumentCardSkeleton() {
  return (
    <div className="flex items-start gap-4 px-5 py-4 border-b border-border last:border-b-0">
      <div className="skeleton h-9 w-9 rounded-md shrink-0" />
      <div className="flex-1 space-y-2 pt-0.5">
        <div className="skeleton h-3.5 w-1/2 rounded" />
        <div className="skeleton h-2.5 w-1/3 rounded" />
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div>
      <div className="skeleton h-8 w-64 rounded mb-3" />
      <div className="skeleton h-4 w-48 rounded mb-10" />
      <div className="skeleton h-24 w-full rounded-xl mb-10" />
      <div className="flex gap-2.5 mb-10">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="skeleton h-10 w-32 rounded-md" />
        ))}
      </div>
      <div className="skeleton h-24 w-full rounded-lg" />
    </div>
  );
}

export function QuizSkeleton() {
  return (
    <div className="rounded-lg border border-border bg-surface px-6 py-6">
      <div className="skeleton h-2.5 w-24 rounded mb-4" />
      <div className="skeleton h-5 w-full rounded mb-2" />
      <div className="skeleton h-5 w-2/3 rounded mb-6" />
      <div className="space-y-2.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-11 w-full rounded-md" />
        ))}
      </div>
    </div>
  );
}

export function FlashcardSkeleton() {
  return <div className="skeleton h-60 w-full rounded-xl" />;
}

export function SummarySkeleton() {
  return (
    <div className="space-y-3">
      <div className="skeleton h-5 w-1/3 rounded" />
      <div className="skeleton h-3 w-full rounded" />
      <div className="skeleton h-3 w-full rounded" />
      <div className="skeleton h-3 w-4/5 rounded" />
      <div className="skeleton h-5 w-1/4 rounded mt-5" />
      <div className="skeleton h-3 w-full rounded" />
      <div className="skeleton h-3 w-3/4 rounded" />
    </div>
  );
}

export function ChatMessageSkeleton() {
  return (
    <div className="max-w-[85%] border-l-2 border-border pl-4">
      <div className="skeleton h-2.5 w-14 rounded mb-2" />
      <div className="space-y-2">
        <div className="skeleton h-3 w-full rounded" />
        <div className="skeleton h-3 w-5/6 rounded" />
        <div className="skeleton h-3 w-2/3 rounded" />
      </div>
    </div>
  );
}

export function StudyPlanSkeleton() {
  return (
    <div className="space-y-3">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="skeleton h-16 w-full rounded-lg" />
      ))}
    </div>
  );
}
