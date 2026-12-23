import { ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { UserRole } from '../../types';
import { ROLE_LABELS } from '../../utils/permissions';

export interface RoleBadgeProps {
  role: UserRole;
  showIcon?: boolean;
}

const ROLE_STYLES: Record<
  UserRole,
  { className: string; icon: LucideIcon }
> = {
  admin: {
    className: 'border-violet-500/45 bg-violet-500/15 text-violet-200',
    icon: ShieldCheck,
  },
  user: {
    className: 'border-cyan-400/40 bg-cyan-400/10 text-cyan-300',
    icon: Sparkles,
  },
  guest: {
    className: 'border-zinc-700 bg-zinc-900 text-zinc-300',
    icon: UserCheck,
  },
};

export function RoleBadge({ role, showIcon = true }: RoleBadgeProps) {
  const { className, icon: Icon } = ROLE_STYLES[role];

  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
        className,
      ].join(' ')}
    >
      {showIcon && <Icon className="h-3.5 w-3.5 shrink-0" />}
      <span>{ROLE_LABELS[role]}</span>
    </span>
  );
}
