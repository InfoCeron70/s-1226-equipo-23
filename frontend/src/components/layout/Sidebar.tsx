import { useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Code2,
  User,
  Users,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { NavLink } from 'react-router-dom';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  hint: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    to: '/studio',
    label: 'Estudio',
    icon: Code2,
    hint: 'Live coding y sintetizador',
  },
  {
    to: '/tutorials',
    label: 'Tutoriales',
    icon: BookOpen,
    hint: 'Lecciones guiadas con XP',
  },
  {
    to: '/community',
    label: 'Comunidad',
    icon: Users,
    hint: 'Explora tracks y snippets',
  },
  {
    to: '/profile',
    label: 'Perfil',
    icon: User,
    hint: 'Nivel, progreso y medallas',
  },
];

export interface SidebarProps {
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ isMobileOpen, onCloseMobile }: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <>
      {/* Backdrop en móvil */}
      {isMobileOpen && (
        <button
          type="button"
          aria-label="Cerrar menú lateral"
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-black/65 backdrop-blur-xs md:hidden"
        />
      )}

      <aside
        aria-label="Navegación principal"
        className={[
          'fixed inset-y-0 left-0 z-40 flex flex-col border-r border-zinc-800/90 bg-zinc-950/95 transition-all duration-200 md:static md:translate-x-0',
          isMobileOpen ? 'translate-x-0' : '-translate-x-full',
          isCollapsed ? 'w-68 md:w-[72px]' : 'w-68',
        ].join(' ')}
      >
        {/* Cabecera móvil + control de colapso en escritorio */}
        <div className="flex h-12 items-center justify-between border-b border-zinc-800/80 px-3.5">
          <span
            className={[
              'text-xs font-semibold tracking-widest text-zinc-400 uppercase',
              isCollapsed ? 'md:hidden' : '',
            ].join(' ')}
          >
            Workspace
          </span>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Cerrar navegación"
            className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-900 hover:text-zinc-100 md:hidden"
          >
            <X className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsCollapsed((prev) => !prev)}
            aria-label={isCollapsed ? 'Expandir barra lateral' : 'Colapsar barra lateral'}
            title={isCollapsed ? 'Expandir barra lateral' : 'Colapsar barra lateral'}
            className={[
              'hidden rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-900 hover:text-cyan-400 md:inline-flex',
              isCollapsed ? 'mx-auto' : '',
            ].join(' ')}
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Enlaces de navegación */}
        <nav className="flex-1 space-y-1.5 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onCloseMobile}
                title={isCollapsed ? item.label : undefined}
                className={({ isActive }) =>
                  [
                    'group relative flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all duration-150',
                    isCollapsed ? 'md:justify-center md:px-0' : '',
                    isActive
                      ? 'border-cyan-400/40 bg-cyan-400/10 text-cyan-400 shadow-[0_0_16px_rgb(34_211_238_/_0.14)]'
                      : 'border-transparent text-zinc-300 hover:border-zinc-800 hover:bg-zinc-900/70 hover:text-zinc-100',
                  ].join(' ')
                }
              >
                {({ isActive }) => (
                  <>
                    {/* Indicador vertical neón */}
                    <span
                      aria-hidden="true"
                      className={[
                        'absolute left-0 top-2 bottom-2 w-0.5 rounded-r-full transition-opacity',
                        isActive ? 'bg-cyan-400 opacity-100' : 'opacity-0',
                      ].join(' ')}
                    />
                    <Icon
                      className={[
                        'h-4 w-4 shrink-0 transition-colors',
                        isActive
                          ? 'text-cyan-400'
                          : 'text-zinc-400 group-hover:text-zinc-100',
                      ].join(' ')}
                    />
                    <div
                      className={[
                        'min-w-0 flex-1',
                        isCollapsed ? 'md:hidden' : '',
                      ].join(' ')}
                    >
                      <div className="truncate text-sm font-semibold leading-tight">
                        {item.label}
                      </div>
                      <div
                        className={[
                          'truncate text-sm font-normal leading-snug',
                          isActive ? 'text-cyan-200/90' : 'text-zinc-400',
                        ].join(' ')}
                      >
                        {item.hint}
                      </div>
                    </div>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Pie discreto DAW */}
        <div
          className={[
            'border-t border-zinc-800/80 px-4 py-3 text-xs font-medium text-zinc-300',
            isCollapsed ? 'md:hidden' : '',
          ].join(' ')}
        >
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" />
            <span>Audio Engine Standby</span>
          </div>
        </div>
      </aside>
    </>
  );
}
