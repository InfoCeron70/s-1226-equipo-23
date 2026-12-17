import type { LucideIcon } from 'lucide-react';

export interface ModulePlaceholderProps {
  title: string;
  subtitle: string;
  description: string;
  icon: LucideIcon;
  badgeText?: string;
}

export function ModulePlaceholder({
  title,
  subtitle,
  description,
  icon: Icon,
  badgeText = 'Próximamente',
}: ModulePlaceholderProps) {
  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-400/10 text-cyan-400 shadow-[0_0_16px_rgb(34_211_238_/_0.15)]">
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-100">
              {title}
            </h1>
            <p className="text-sm text-zinc-400">{subtitle}</p>
          </div>
        </div>

        <span className="rounded-full border border-violet-500/35 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-300">
          {badgeText}
        </span>
      </header>

      <div className="daw-panel p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee]"
          />
          <div className="space-y-1.5">
            <h2 className="text-base font-semibold text-zinc-100">
              Módulo en preparación
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-zinc-400">
              {description}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
