import type { ReactNode } from 'react';
import { ArrowLeft, Lock, LogIn, ShieldAlert } from 'lucide-react';
import { Link, Navigate, Outlet } from 'react-router-dom';
import { isUsingMocks } from '../services';
import { useAppStore } from '../store/useAppStore';
import type { UserRole } from '../types';
import {
  ROLE_LABELS,
  hasAllowedRole,
  isAuthenticated,
} from '../utils/permissions';
import { LoadingState, RoleBadge } from './ui';

export interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  redirectTo?: string;
  children?: ReactNode;
}

export function ProtectedRoute({
  allowedRoles,
  redirectTo,
  children,
}: ProtectedRouteProps) {
  const currentUser = useAppStore((state) => state.currentUser);
  const isAuthReady = useAppStore((state) => state.isAuthReady);
  const setMockRole = useAppStore((state) => state.setMockRole);
  const openAuthModal = useAppStore((state) => state.openAuthModal);

  if (!isAuthReady) {
    return <LoadingState message="Verificando permisos de acceso..." />;
  }

  const isAllowed = allowedRoles
    ? hasAllowedRole(currentUser, allowedRoles)
    : isAuthenticated(currentUser);

  if (isAllowed) {
    return <>{children ?? <Outlet />}</>;
  }

  if (redirectTo) {
    return <Navigate to={redirectTo} replace />;
  }

  const authenticated = isAuthenticated(currentUser);
  const mocksEnabled = isUsingMocks();

  return (
    <section
      aria-label="Acceso restringido"
      className="daw-panel mx-auto mt-6 max-w-xl border-amber-500/35 bg-zinc-900/85 p-6 text-center sm:p-8"
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-300">
        {authenticated ? (
          <ShieldAlert className="h-6 w-6" />
        ) : (
          <Lock className="h-6 w-6" />
        )}
      </div>

      <div className="mt-4 space-y-2">
        <div className="flex items-center justify-center gap-2">
          <h1 className="text-xl font-bold text-zinc-100 sm:text-2xl">
            Acceso restringido
          </h1>
          <RoleBadge role={currentUser.role} />
        </div>

        <p className="text-sm leading-relaxed text-zinc-300">
          {authenticated
            ? `Tu rol actual (${ROLE_LABELS[currentUser.role]}) no tiene permisos para acceder a esta sección.`
            : 'Inicia sesión para continuar y desbloquear tu perfil, medallas y funciones de guardado.'}
        </p>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/studio"
          className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-2 text-sm font-medium text-zinc-200 transition-colors hover:border-zinc-600 hover:text-zinc-100"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Volver al Estudio</span>
        </Link>

        {!authenticated && (
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className="inline-flex items-center gap-2 rounded-lg border border-cyan-400/45 bg-cyan-400/15 px-4 py-2 text-sm font-semibold text-cyan-200 transition-colors hover:border-cyan-400/75 hover:bg-cyan-400/25 cursor-pointer"
          >
            <LogIn className="h-4 w-4" />
            <span>Iniciar sesión</span>
          </button>
        )}

        {mocksEnabled && (!allowedRoles || allowedRoles.includes('user')) && (
          <button
            type="button"
            onClick={() => setMockRole('user')}
            className="inline-flex items-center gap-2 rounded-lg border border-cyan-400/35 bg-cyan-400/10 px-4 py-2 text-sm font-semibold text-cyan-300 transition-colors hover:border-cyan-400/75 hover:bg-cyan-400/20 cursor-pointer"
          >
            <span>Probar como Creador</span>
          </button>
        )}

        {mocksEnabled && (!allowedRoles || allowedRoles.includes('admin')) && (
          <button
            type="button"
            onClick={() => setMockRole('admin')}
            className="inline-flex items-center gap-2 rounded-lg border border-violet-500/45 bg-violet-500/15 px-4 py-2 text-sm font-semibold text-violet-200 transition-colors hover:border-violet-400/75 hover:bg-violet-500/25 cursor-pointer"
          >
            <span>Probar como Admin</span>
          </button>
        )}
      </div>
    </section>
  );
}
