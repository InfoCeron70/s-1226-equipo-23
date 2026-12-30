import { AudioWaveform, LogIn, LogOut, Menu, Sparkles } from 'lucide-react';
import { isUsingMocks } from '../../services';
import { useAppStore } from '../../store/useAppStore';
import type { UserRole } from '../../types';
import { ROLE_LABELS, isAuthenticated } from '../../utils/permissions';
import { RoleBadge, UserAvatar } from '../ui';

export interface TopBarProps {
  onOpenMobileMenu: () => void;
}

const DEV_ROLES: UserRole[] = ['guest', 'user', 'admin'];

export function TopBar({ onOpenMobileMenu }: TopBarProps) {
  const currentUser = useAppStore((state) => state.currentUser);
  const setMockRole = useAppStore((state) => state.setMockRole);
  const openAuthModal = useAppStore((state) => state.openAuthModal);
  const logout = useAppStore((state) => state.logout);

  const authenticated = isAuthenticated(currentUser);
  const mocksEnabled = isUsingMocks();
  const xpPercentage = authenticated
    ? Math.min(
        100,
        Math.max(0, Math.round((currentUser.xp / currentUser.maxXp) * 100)),
      )
    : 0;

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-zinc-800/90 bg-zinc-950/90 px-4 backdrop-blur-md">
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

      {/* Centro/Derecha: selector dev de roles (solo en modo mocks) + usuario + Auth */}
      <div className="flex items-center gap-3">
        {mocksEnabled && (
          <div
            role="group"
            aria-label="Selector rápido de rol en modo mock"
            className="hidden items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900/90 p-1 lg:flex"
          >
            <span className="px-1.5 font-mono text-xs font-semibold text-zinc-400">
              MOCK:
            </span>
            {DEV_ROLES.map((role) => {
              const isSelected = currentUser.role === role;
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => setMockRole(role)}
                  aria-pressed={isSelected}
                  className={[
                    'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer',
                    isSelected
                      ? 'bg-cyan-400/20 text-cyan-300 ring-1 ring-cyan-400/40'
                      : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200',
                  ].join(' ')}
                >
                  {ROLE_LABELS[role]}
                </button>
              );
            })}
          </div>
        )}

        <div className="hidden flex-col items-end gap-1 sm:flex">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-semibold text-zinc-100">
              {currentUser.name}
            </span>
            <RoleBadge role={currentUser.role} showIcon={false} />
            {authenticated && (
              <span className="inline-flex items-center gap-1 rounded-md border border-cyan-400/35 bg-cyan-400/10 px-2 py-0.5 text-xs font-semibold text-cyan-300">
                <Sparkles className="h-3.5 w-3.5" />
                Nivel {currentUser.level}
              </span>
            )}
          </div>

          {authenticated ? (
            <div className="flex items-center gap-2.5">
              <div
                className="h-2 w-32 overflow-hidden rounded-full bg-zinc-800"
                role="progressbar"
                aria-label="Progreso de experiencia"
                aria-valuenow={currentUser.xp}
                aria-valuemin={0}
                aria-valuemax={currentUser.maxXp}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500 transition-all duration-300"
                  style={{ width: `${xpPercentage}%` }}
                />
              </div>
              <span className="font-mono text-xs font-medium text-zinc-300">
                {currentUser.xp} / {currentUser.maxXp} XP
              </span>
            </div>
          ) : (
            <span className="text-xs text-zinc-400">
              Modo demo · Sin sesión activa
            </span>
          )}
        </div>

        {/* Vista compacta en móvil */}
        <div className="flex items-center gap-1.5 sm:hidden">
          <RoleBadge role={currentUser.role} showIcon={false} />
        </div>

        <UserAvatar
          name={currentUser.name}
          avatarUrl={currentUser.avatarUrl}
          size="sm"
        />

        {authenticated ? (
          <button
            type="button"
            onClick={logout}
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-rose-500/50 hover:bg-rose-500/10 hover:text-rose-200 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Salir</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-400/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 transition-colors hover:border-cyan-400/75 hover:bg-cyan-400/20 cursor-pointer"
          >
            <LogIn className="h-3.5 w-3.5" />
            <span>Iniciar sesión</span>
          </button>
        )}
      </div>
    </header>
  );
}
