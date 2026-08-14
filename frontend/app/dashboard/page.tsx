'use client';

import { useAsync } from '@/hooks/useAsync';
import { documentsApi, progressApi } from '@/lib/api/features';
import { DashboardSkeleton } from '@/components/feedback/Skeletons';
import { StudyHeader } from '@/features/dashboard/StudyHeader';
import { ContinueStudying } from '@/features/dashboard/ContinueStudying';
import { DeskTools } from '@/features/dashboard/DeskTools';
import { StudyMetrics } from '@/features/dashboard/StudyMetrics';
import { RecommendedActions } from '@/features/dashboard/RecommendedActions';

export default function DashboardPage() {
  const documentsState = useAsync(() => documentsApi.list(), []);
  const progressState = useAsync(() => progressApi.summary(), []);

  const loading = documentsState.state.status === 'loading' || progressState.state.status === 'loading';

  if (loading) {
    return <DashboardSkeleton />;
  }

  const documents = documentsState.state.status === 'success' ? documentsState.state.data : [];
  const progress = progressState.state.status === 'success' ? progressState.state.data : null;
  const recentDoc = [...documents].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))[0] ?? null;
  const readyRecentDoc = recentDoc && recentDoc.status === 'ready' ? recentDoc : null;

  return (
    <div>
      <StudyHeader recentDoc={readyRecentDoc} />

      <ContinueStudying document={readyRecentDoc} />

      <DeskTools />

      <StudyMetrics
        documentsProcessed={progress?.documentsProcessed ?? 0}
        quizzesCompleted={progress?.quizzesCompleted ?? 0}
        averageAccuracy={progress?.averageAccuracy ?? 0}
        flashcardsReviewed={progress?.flashcardsReviewed ?? 0}
      />

      {progress && <RecommendedActions actions={progress.recommendedActions} />}
    </div>
  );
}
