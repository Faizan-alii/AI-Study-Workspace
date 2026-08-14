'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  FolderOpen,
  MessageSquare,
  FileText,
  Layers,
  ListChecks,
  CalendarDays,
  TrendingUp,
  Settings,
  UserCircle,
  BookOpen,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils/format';

const WORKSPACE_ITEMS = [
  { href: '/dashboard', label: 'Home', icon: Home },
  { href: '/documents', label: 'My Documents', icon: FolderOpen },
  { href: '/chat', label: 'Ask AI', icon: MessageSquare },
  { href: '/summaries', label: 'Summaries', icon: FileText },
  { href: '/flashcards', label: 'Flashcards', icon: Layers },
  { href: '/quizzes', label: 'Quizzes', icon: ListChecks },
];

const STUDY_ITEMS = [
  { href: '/study-plan', label: 'Study Plan', icon: CalendarDays },
  { href: '/progress', label: 'Progress', icon: TrendingUp },
];

const BOTTOM_ITEMS = [
  { href: '/settings', label: 'Settings', icon: Settings },
  { href: '/profile', label: 'Profile', icon: UserCircle },
];

function NavLink({
  href,
  label,
  icon: Icon,
  active,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: typeof Home;
  active: boolean;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={cn(
        'relative flex items-center gap-2.5 rounded-sm pl-3 pr-2.5 py-[7px] text-[13px] transition-all duration-200 ease-calm',
        active ? 'bg-surface-muted text-ink-900 font-medium' : 'text-ink-500 hover:bg-surface-muted/60 hover:text-ink-800',
      )}
    >
      {active && (
        <span className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-terracotta animate-fade-in" aria-hidden />
      )}
      <Icon className="h-[15px] w-[15px] shrink-0" strokeWidth={1.75} />
      <span className="truncate">{label}</span>
    </Link>
  );
}

function NavGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <p className="px-3 mb-1.5 text-[10.5px] font-medium text-ink-400 uppercase tracking-[0.08em]">{label}</p>
      <div className="space-y-[1px]">{children}</div>
    </div>
  );
}

function SidebarContent({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-4 pt-5 pb-6">
        <div className="h-7 w-7 rounded-sm bg-terracotta/90 flex items-center justify-center shrink-0">
          <BookOpen className="h-3.5 w-3.5 text-surface" strokeWidth={1.75} />
        </div>
        <span className="font-serif text-[15px] text-ink-900 leading-tight">
          Study Workspace
        </span>
      </div>

      <nav className="flex-1 px-3 overflow-y-auto scrollbar-thin">
        <NavGroup label="Workspace">
          {WORKSPACE_ITEMS.map((item) => (
            <NavLink key={item.href} {...item} active={pathname === item.href} onNavigate={onNavigate} />
          ))}
        </NavGroup>
        <NavGroup label="Study">
          {STUDY_ITEMS.map((item) => (
            <NavLink key={item.href} {...item} active={pathname === item.href} onNavigate={onNavigate} />
          ))}
        </NavGroup>
      </nav>

      <div className="px-3 pb-4 pt-3 border-t border-border/70 space-y-[1px]">
        {BOTTOM_ITEMS.map((item) => (
          <NavLink key={item.href} {...item} active={pathname === item.href} onNavigate={onNavigate} />
        ))}
      </div>
    </div>
  );
}

export function Sidebar({ mobileOpen, onClose }: { mobileOpen: boolean; onClose: () => void }) {
  const pathname = usePathname();

  return (
    <>
      <aside className="hidden md:flex md:w-56 md:flex-col md:border-r md:border-border/70 md:bg-surface shrink-0">
        <SidebarContent pathname={pathname} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-ink-900/25 animate-fade-in" onClick={onClose} />
          <div className="absolute left-0 top-0 h-full w-64 bg-surface shadow-lift animate-slide-up">
            <button
              onClick={onClose}
              aria-label="Close menu"
              className="absolute right-3 top-5 text-ink-400 hover:text-ink-900"
            >
              <X className="h-4.5 w-4.5" />
            </button>
            <SidebarContent pathname={pathname} onNavigate={onClose} />
          </div>
        </div>
      )}
    </>
  );
}
