'use client';

import { UserCircle } from 'lucide-react';
import { useAsync } from '@/hooks/useAsync';
import { progressApi } from '@/lib/api/features';

export default function ProfilePage() {
  const { state } = useAsync(() => progressApi.summary(), []);
  const progress = state.status === 'success' ? state.data : null;

  return (
    <div className="max-w-xl">
      <div className="mb-8">
        <h1 className="font-serif text-2xl text-ink-900">Profile</h1>
        <p className="text-[13.5px] text-ink-500 mt-1.5">Your study workspace at a glance.</p>
      </div>

      <div className="rounded-lg border border-border bg-surface px-6 py-6 flex items-center gap-4 mb-6">
        <div className="h-12 w-12 rounded-full bg-accent-subtle flex items-center justify-center shrink-0">
          <UserCircle className="h-6 w-6 text-accent" strokeWidth={1.5} />
        </div>
        <div>
          <p className="font-serif text-[17px] text-ink-900">Faizan</p>
          <p className="text-[12.5px] text-ink-500">Student</p>
        </div>
      </div>

      {progress && (
        <div className="rounded-lg border border-border bg-surface divide-x divide-border grid grid-cols-3 text-center">
          <div className="px-4 py-5">
            <p className="stat-figure text-lg text-ink-900">{progress.documentsProcessed}</p>
            <p className="text-[12px] text-ink-500 mt-0.5">Documents</p>
          </div>
          <div className="px-4 py-5">
            <p className="stat-figure text-lg text-ink-900">{progress.quizzesCompleted}</p>
            <p className="text-[12px] text-ink-500 mt-0.5">Quizzes</p>
          </div>
          <div className="px-4 py-5">
            <p className="stat-figure text-lg text-ink-900">{progress.averageAccuracy}%</p>
            <p className="text-[12px] text-ink-500 mt-0.5">Accuracy</p>
          </div>
        </div>
      )}
    </div>
  );
}
