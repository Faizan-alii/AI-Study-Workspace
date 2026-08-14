import Link from 'next/link';
import { Upload, MessageSquare, ListChecks, Layers, FileText } from 'lucide-react';
import { SectionLabel } from '@/components/ui/Card';

const TOOLS = [
  { href: '/documents', label: 'Upload notes', icon: Upload },
  { href: '/chat', label: 'Ask my notes', icon: MessageSquare },
  { href: '/quizzes', label: 'Create quiz', icon: ListChecks },
  { href: '/flashcards', label: 'Make flashcards', icon: Layers },
  { href: '/summaries', label: 'Summarize', icon: FileText },
];

export function DeskTools() {
  return (
    <div className="mb-10">
      <SectionLabel>On your desk</SectionLabel>
      <div className="flex flex-wrap gap-2.5">
        {TOOLS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3.5 py-2.5 text-[13px] text-ink-700 hover:border-border-strong hover:bg-surface-muted press-feedback transition-colors duration-150"
          >
            <Icon className="h-[15px] w-[15px] text-ink-500" strokeWidth={1.5} />
            {label}
          </Link>
        ))}
      </div>
    </div>
  );
}
