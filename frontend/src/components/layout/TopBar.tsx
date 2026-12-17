import { AudioWaveform, Menu, Sparkles } from 'lucide-react';
import { mockUser } from '../../data/mockData';
import { UserAvatar } from '../ui';

export interface TopBarProps {
  onOpenMobileMenu: () => void;
}

export function TopBar({ onOpenMobileMenu }: TopBarProps) {
  const xpPercentage = Math.min(
    100,
    Math.max(0, Math.round((mockUser.xp / mockUser.maxXp) * 100)),
  );

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-zinc-800/90 bg-zinc-950/90 px-4 backdrop-blur-md">
      {/* Izquierda: botón móvil + marca CodeVibe */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Abrir menú de navegación"
          className="inline-flex rounded-lg border border-zinc-800 bg-zinc-900/70 p-2 text-zinc-300 transition-colors hover:border-zinc-700 hover:text-cyan-400 md:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-400/35 bg-cyan-400/10 text-cyan-400 shadow-[0_0_16px_rgb(34_211_238_/_0.22)]">
            <AudioWaveform className="h-5 w-5" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold tracking-tight text-zinc-100">
              Code<span className="text-cyan-400">Vibe</span>
            </span>
            <span className="hidden rounded border border-violet-500/35 bg-violet-500/15 px-2 py-0.5 text-xs font-medium tracking-wide text-violet-200 uppercase sm:inline-block">
              Studio DAW
            </span>
          </div>
        </div>
      </div>

      {/* Derecha: resumen de usuario (Nivel, barra mini XP y avatar) */}
      <div className="flex items-center gap-3.5">
        <div className="hidden flex-col items-end gap-1 sm:flex">
          <div className="flex items-center gap-2.5 text-sm">
            <span className="font-semibold text-zinc-100">{mockUser.name}</span>
            <span className="inline-flex items-center gap-1 rounded-md border border-cyan-400/35 bg-cyan-400/10 px-2 py-0.5 text-xs font-semibold text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              Nivel {mockUser.level}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div
              className="h-2 w-32 overflow-hidden rounded-full bg-zinc-800"
              role="progressbar"
              aria-label="Progreso de experiencia"
              aria-valuenow={mockUser.xp}
              aria-valuemin={0}
              aria-valuemax={mockUser.maxXp}
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500 transition-all duration-300"
                style={{ width: `${xpPercentage}%` }}
              />
            </div>
            <span className="font-mono text-xs font-medium text-zinc-300">
              {mockUser.xp} / {mockUser.maxXp} XP
            </span>
          </div>
        </div>

        {/* Vista compacta en móvil */}
        <div className="flex items-center gap-1.5 sm:hidden">
          <span className="rounded-md border border-cyan-400/35 bg-cyan-400/10 px-2 py-0.5 text-xs font-semibold text-cyan-300">
            Nv. {mockUser.level}
          </span>
        </div>

        <UserAvatar name={mockUser.name} avatarUrl={mockUser.avatarUrl} size="sm" />
      </div>
    </header>
  );
}
