'use client';

import { SectionLabel } from '@/components/ui/Card';
import { Label, Input } from '@/components/ui/Input';

export default function SettingsPage() {
  return (
    <div className="max-w-xl">
      <div className="mb-8">
        <h1 className="font-serif text-2xl text-ink-900">Settings</h1>
        <p className="text-[13.5px] text-ink-500 mt-1.5">Manage your workspace preferences.</p>
      </div>

      <div className="mb-10">
        <SectionLabel>API connection</SectionLabel>
        <div className="rounded-lg border border-border bg-surface px-6 py-6">
          <Label>Backend API URL</Label>
          <Input value={process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001'} readOnly />
          <p className="text-[12px] text-ink-400 mt-2">
            Configured via <code className="stat-figure">NEXT_PUBLIC_API_URL</code> in your environment.
          </p>
        </div>
      </div>

      <div>
        <SectionLabel>About</SectionLabel>
        <div className="rounded-lg border border-border bg-surface px-6 py-6 text-[13px] text-ink-600 leading-relaxed space-y-2">
          <p>AI Study Workspace turns your uploaded notes into an interactive study system.</p>
          <p className="text-[12px] text-ink-400">No database is used — everything is stored locally on your backend server.</p>
        </div>
      </div>
    </div>
  );
}
