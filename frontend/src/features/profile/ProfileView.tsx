import { useState } from 'react';
import {
  ArrowUpRight,
  AudioWaveform,
  Award,
  Calendar,
  CheckCircle2,
  Disc3,
  FolderCode,
  Gauge,
  Heart,
  Lock,
  Mail,
  Music2,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ErrorState,
  LoadingState,
  RoleBadge,
  UserAvatar,
} from '../../components/ui';
import { mockBadges } from '../../data/mockData';
import { useAsyncData } from '../../hooks/useAsyncData';
import { codevibeApi } from '../../services';
import { MAX_BPM, MIN_BPM, useAppStore } from '../../store/useAppStore';
import type { Project } from '../../types';
import { formatDisplayDate } from '../../utils/formatDate';
import { canDeleteProject } from '../../utils/permissions';

const BADGE_ICON_MAP: Record<string, LucideIcon> = {
  Disc3,
  AudioWaveform,
  Sparkles,
};

export function ProfileView() {
  const storeUser = useAppStore((state) => state.currentUser);
  const setCode = useAppStore((state) => state.setCode);
  const setBpm = useAppStore((state) => state.setBpm);
  const navigate = useNavigate();

  const {
    data: fetchedUser,
    isLoading: isLoadingUser,
    error: userError,
    retry: retryUser,
  } = useAsyncData(codevibeApi.getCurrentUser, storeUser.role);

  const {
    data: myProjects,
    setData: setMyProjects,
    isLoading: isLoadingProjects,
    error: projectsError,
    retry: retryProjects,
  } = useAsyncData(codevibeApi.getMyProjects, storeUser.role);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [projectActionError, setProjectActionError] = useState<string | null>(
    null,
  );

  const user = fetchedUser
    ? {
        ...fetchedUser,
        email: fetchedUser.email ?? storeUser.email,
      }
    : null;

  const xpPercentage = user
    ? Math.min(100, Math.max(0, Math.round((user.xp / user.maxXp) * 100)))
    : 0;
  const xpRemaining = user ? Math.max(0, user.maxXp - user.xp) : 0;

  const unlockedById = new Map(
    (user?.badges ?? []).map((badge) => [badge.id, badge]),
  );

  const ownProjects = myProjects ?? [];

  const handleOpenInStudio = (project: Project) => {
    setCode(project.code);
    setBpm(Math.min(MAX_BPM, Math.max(MIN_BPM, project.bpm)));
    navigate('/studio');
  };

  const handleDeleteProject = async (projectId: string) => {
    if (deletingId) return;

    setProjectActionError(null);
    setDeletingId(projectId);

    try {
      await codevibeApi.deleteProject(projectId);
      setMyProjects((prev) =>
        prev ? prev.filter((item) => item.id !== projectId) : null,
      );
      setConfirmDeleteId(null);
    } catch (err) {
      setProjectActionError(
        err instanceof Error
          ? err.message
          : 'No se pudo eliminar el proyecto.',
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-400/10 text-cyan-400 shadow-[0_0_16px_rgb(34_211_238_/_0.15)]">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
              Perfil
            </h1>
            <p className="text-sm text-zinc-300 sm:text-base">
              Datos de cuenta, tus proyectos guardados y vitrina de medallas
            </p>
          </div>
        </div>

        {user && <RoleBadge role={user.role} />}
      </header>

      {isLoadingUser ? (
        <LoadingState message="Cargando perfil del creador..." />
      ) : userError ? (
        <ErrorState message={userError} onRetry={retryUser} />
      ) : user ? (
        <>
          {/* Tarjeta principal de usuario y barra de XP */}
          <div className="daw-panel p-6 sm:p-7">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <UserAvatar
                name={user.name}
                avatarUrl={user.avatarUrl}
                size="lg"
              />

              <div className="min-w-0 flex-1 space-y-3.5">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-xl font-bold text-zinc-100 sm:text-2xl">
                    {user.name}
                  </h2>
                  <RoleBadge role={user.role} />
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-400/10 px-3 py-0.5 text-xs font-semibold text-cyan-300 sm:text-sm">
                    <Sparkles className="h-3.5 w-3.5" />
                    Nivel {user.level}
                  </span>
                  <span className="rounded-full border border-violet-500/40 bg-violet-500/15 px-3 py-0.5 text-xs font-medium text-violet-200 sm:text-sm">
                    {user.badges.length} / {mockBadges.length} medallas
                  </span>
                </div>

                <div className="flex items-center gap-2 text-sm text-zinc-300">
                  <Mail className="h-4 w-4 shrink-0 text-cyan-400" />
                  <span className="truncate">
                    {user.email ?? 'Sin correo registrado'}
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-medium text-zinc-200">
                      Experiencia hacia Nivel {user.level + 1}
                    </span>
                    <span className="font-mono font-semibold text-cyan-300">
                      {user.xp} / {user.maxXp} XP ({xpPercentage}%)
                    </span>
                  </div>

                  <div
                    className="h-3 w-full overflow-hidden rounded-full bg-zinc-800"
                    role="progressbar"
                    aria-label="Progreso total de XP"
                    aria-valuenow={user.xp}
                    aria-valuemin={0}
                    aria-valuemax={user.maxXp}
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-violet-500 to-emerald-400 transition-all duration-300"
                      style={{ width: `${xpPercentage}%` }}
                    />
                  </div>

                  <p className="text-sm text-zinc-300">
                    Faltan{' '}
                    <span className="font-mono font-semibold text-zinc-100">
                      {xpRemaining} XP
                    </span>{' '}
                    para alcanzar el siguiente nivel.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Mis proyectos */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <FolderCode className="h-5 w-5 text-cyan-400" />
                <h2 className="text-lg font-semibold text-zinc-100">
                  Mis proyectos
                </h2>
                {!isLoadingProjects && !projectsError && (
                  <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-0.5 font-mono text-xs text-zinc-200">
                    {ownProjects.length}
                  </span>
                )}
              </div>

              <Link
                to="/studio"
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-400/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 transition-colors hover:border-cyan-400/75 hover:bg-cyan-400/20 sm:text-sm"
              >
                <Music2 className="h-4 w-4" />
                <span>Nuevo en Estudio</span>
              </Link>
            </div>

            {projectActionError && (
              <div
                role="alert"
                className="flex items-center justify-between gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-200"
              >
                <span>{projectActionError}</span>
                <button
                  type="button"
                  onClick={() => setProjectActionError(null)}
                  aria-label="Cerrar aviso de error"
                  className="rounded p-1 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {isLoadingProjects ? (
              <LoadingState message="Cargando tus proyectos guardados..." />
            ) : projectsError ? (
              <ErrorState message={projectsError} onRetry={retryProjects} />
            ) : ownProjects.length === 0 ? (
              <div className="daw-panel flex flex-col items-center justify-center gap-4 px-6 py-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900 text-cyan-400">
                  <Music2 className="h-6 w-6" />
                </div>
                <div className="max-w-md space-y-1">
                  <h3 className="text-base font-semibold text-zinc-100">
                    Todavía no tienes proyectos propios
                  </h3>
                  <p className="text-sm text-zinc-300">
                    Abre el Estudio, compone un patrón musical y guárdalo para
                    verlo aquí y compartirlo con la comunidad.
                  </p>
                </div>
                <Link
                  to="/studio"
                  className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/45 bg-emerald-500/15 px-4 py-2 text-sm font-semibold text-emerald-300 transition-colors hover:border-emerald-400/75 hover:bg-emerald-500/25"
                >
                  <span>Ir al Estudio</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {ownProjects.map((project) => {
                  const isConfirming = confirmDeleteId === project.id;
                  const isDeleting = deletingId === project.id;
                  const allowDelete = canDeleteProject(user, project);

                  return (
                    <article
                      key={project.id}
                      className="daw-panel flex flex-col justify-between gap-4 p-5 transition-colors hover:border-zinc-600"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="truncate text-base font-semibold text-zinc-100 sm:text-lg">
                              {project.title}
                            </h3>
                            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-zinc-300">
                              <span className="inline-flex items-center gap-1 font-mono text-cyan-300">
                                <Gauge className="h-3.5 w-3.5" />
                                {project.bpm} BPM
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                                {formatDisplayDate(project.createdAt)}
                              </span>
                              <span className="inline-flex items-center gap-1 text-rose-300">
                                <Heart className="h-3.5 w-3.5" />
                                {project.likes}
                              </span>
                            </div>
                          </div>
                        </div>

                        <pre className="max-h-28 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs leading-5 text-zinc-200">
                          <code>{project.code}</code>
                        </pre>

                        {isConfirming && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs">
                            <span className="font-medium text-rose-200">
                              ¿Eliminar &ldquo;{project.title}&rdquo;?
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded border border-zinc-700 bg-zinc-950 px-2.5 py-1 font-medium text-zinc-200 hover:text-zinc-100 disabled:opacity-50 cursor-pointer"
                              >
                                Cancelar
                              </button>
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() =>
                                  void handleDeleteProject(project.id)
                                }
                                className="rounded border border-rose-500/50 bg-rose-500/20 px-2.5 py-1 font-semibold text-rose-200 hover:bg-rose-500/30 disabled:opacity-50 cursor-pointer"
                              >
                                {isDeleting ? 'Eliminando...' : 'Confirmar'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-3 border-t border-zinc-800/90 pt-3">
                        {allowDelete && !isConfirming ? (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(project.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-rose-500/50 hover:text-rose-300 sm:text-sm cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                            <span>Eliminar</span>
                          </button>
                        ) : (
                          <span />
                        )}

                        <button
                          type="button"
                          onClick={() => handleOpenInStudio(project)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300 transition-all hover:border-emerald-400/70 hover:bg-emerald-500/20 sm:text-sm cursor-pointer"
                        >
                          <span>Abrir en Estudio</span>
                          <ArrowUpRight className="h-4 w-4" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Vitrina de medallas */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-zinc-100">
                Vitrina de medallas
              </h2>
              <span className="text-sm text-zinc-300">
                {user.badges.length} desbloqueadas ·{' '}
                {Math.max(0, mockBadges.length - user.badges.length)} por
                conseguir
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {mockBadges.map((badge) => {
                const unlockedBadge = unlockedById.get(badge.id);
                const isUnlocked = Boolean(unlockedBadge);
                const Icon = BADGE_ICON_MAP[badge.icon] ?? Award;
                const unlockedDate = unlockedBadge?.unlockedAt;

                return (
                  <article
                    key={badge.id}
                    className={[
                      'daw-panel flex flex-col justify-between gap-4 p-5 transition-all',
                      isUnlocked
                        ? 'glow-border-cyan bg-zinc-900/95'
                        : 'border-dashed border-zinc-700 bg-zinc-900/50',
                    ].join(' ')}
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        className={[
                          'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border',
                          isUnlocked
                            ? 'border-cyan-400/45 bg-cyan-400/15 text-cyan-300'
                            : 'border-zinc-700 bg-zinc-900 text-zinc-400',
                        ].join(' ')}
                      >
                        <Icon className="h-5 w-5" />
                      </div>

                      <div className="min-w-0 space-y-1.5">
                        <h3
                          className={[
                            'text-base font-semibold',
                            isUnlocked ? 'text-zinc-100' : 'text-zinc-200',
                          ].join(' ')}
                        >
                          {badge.title}
                        </h3>
                        <p
                          className={[
                            'text-sm leading-relaxed',
                            isUnlocked ? 'text-zinc-300' : 'text-zinc-400',
                          ].join(' ')}
                        >
                          {badge.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-zinc-800/90 pt-3 text-sm">
                      {isUnlocked ? (
                        <>
                          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
                            <CheckCircle2 className="h-4 w-4" />
                            Desbloqueada
                          </span>
                          {unlockedDate && (
                            <span className="font-mono text-xs text-zinc-300">
                              {formatDisplayDate(unlockedDate)}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 font-medium text-zinc-400">
                          <Lock className="h-4 w-4" />
                          Bloqueada
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </>
      ) : null}
    </section>
  );
}
