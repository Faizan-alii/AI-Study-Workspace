import { ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-20 px-6">
      <div className="h-10 w-10 rounded-full bg-surface-muted flex items-center justify-center mb-5">
        <Icon className="h-4.5 w-4.5 text-ink-400" strokeWidth={1.5} />
      </div>
      <h3 className="font-serif text-lg text-ink-900">{title}</h3>
      <p className="text-[13.5px] text-ink-500 mt-2 max-w-sm leading-relaxed">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
