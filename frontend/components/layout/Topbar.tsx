'use client';

import { Menu } from 'lucide-react';

export function Topbar({ onMenuClick }: { onMenuClick: () => void }) {
  return (
    <div className="flex h-12 items-center gap-3 border-b border-border/70 bg-surface px-4 md:hidden">
      <button
        onClick={onMenuClick}
        aria-label="Open menu"
        className="text-ink-600 hover:text-ink-900 -ml-1 p-1.5"
      >
        <Menu className="h-5 w-5" strokeWidth={1.75} />
      </button>
      <span className="font-serif text-[14.5px] text-ink-900">Study Workspace</span>
    </div>
  );
}
