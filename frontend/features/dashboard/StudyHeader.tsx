import { StudyDocument } from '@/types';

export function StudyHeader({ recentDoc }: { recentDoc: StudyDocument | null }) {
  return (
    <div className="mb-10">
      <h1 className="font-serif text-[28px] leading-tight text-ink-900">
        {greeting()}, Faizan.
      </h1>
      <p className="text-[14.5px] text-ink-500 mt-1.5">Ready to continue learning?</p>
      {recentDoc && (
        <p className="text-[12.5px] text-ink-400 mt-3 tracking-wide">
          Current focus <span className="text-terracotta mx-1">→</span>
          <span className="text-ink-600">{recentDoc.title}</span>
        </p>
      )}
    </div>
  );
}

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}
