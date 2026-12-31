import { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  Calendar,
  Check,
  FolderCode,
  Gauge,
  Heart,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ErrorState, LoadingState, RoleBadge } from '../../components/ui';
import { mockTutorials } from '../../data/mockData';
import { useAsyncData } from '../../hooks/useAsyncData';
import { codevibeApi } from '../../services';
import { MAX_BPM, MIN_BPM, useAppStore } from '../../store/useAppStore';
import type { Project } from '../../types';
import { formatDisplayDate } from '../../utils/formatDate';
import { canDeleteProject } from '../../utils/permissions';

interface AdminOverviewData {
  projects: Project[];
  tutorialsCount: number;
  jamsCount: number | null;
  fallbackNotices: string[];
}

async function fetchAdminOverview(): Promise<AdminOverviewData> {
  const fallbackNotices: string[] = [];

  let projects: Project[];
  try {
    projects = await codevibeApi.getCommunityProjects({ sort: 'recent' });
  } catch {
    projects = await codevibeApi.getProjects();
  }

  const [tutorialsResult, jamsResult] = await Promise.allSettled([
    codevibeApi.getTutorials(),
    codevibeApi.getCodeJams(),
  ]);

  let tutorialsCount = mockTutorials.length;
  if (tutorialsResult.status === 'fulfilled') {
    tutorialsCount = tutorialsResult.value.length;
  } else {
    fallbackNotices.push(
      'Tutoriales: usando catálogo local de respaldo (endpoint no disponible).',
    );
  }

  let jamsCount: number | null = null;
  if (jamsResult.status === 'fulfilled') {
    jamsCount = jamsResult.value.length;
  } else {
    fallbackNotices.push(
      'Code Jams: sin datos disponibles desde el backend en este momento.',
    );
  }

  return {
    projects,
    tutorialsCount,
    jamsCount,
    fallbackNotices,
  };
}

export function AdminView() {
  const currentUser = useAppStore((state) => state.currentUser);
  const setCode = useAppStore((state) => state.setCode);
  const setBpm = useAppStore((state) => state.setBpm);
  const navigate = useNavigate();

  const {
    data: overview,
    setData: setOverview,
    isLoading,
    error,
    retry,
  } = useAsyncData(fetchAdminOverview);

  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [moderationError, setModerationError] = useState<string | null>(null);
  const [moderationSuccess, setModerationSuccess] = useState<string | null>(
    null,
  );

  const projects = overview?.projects ?? [];
  const totalLikes = projects.reduce((sum, item) => sum + item.likes, 0);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredProjects = normalizedQuery
    ? projects.filter(
        (project) =>
          project.title.toLowerCase().includes(normalizedQuery) ||
          project.authorName.toLowerCase().includes(normalizedQuery) ||
          project.authorId.toLowerCase().includes(normalizedQuery),
      )
    : projects;

  const handleOpenInStudio = (project: Project) => {
    setCode(project.code);
    setBpm(Math.min(MAX_BPM, Math.max(MIN_BPM, project.bpm)));
    navigate('/studio');
  };

  const handleDeleteProject = async (project: Project) => {
    if (deletingId) return;

    setModerationError(null);
    setModerationSuccess(null);
    setDeletingId(project.id);

    try {
      await codevibeApi.deleteProject(project.id);
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              projects: prev.projects.filter((item) => item.id !== project.id),
            }
          : null,
      );
      setConfirmDeleteId(null);
      setModerationSuccess(
        `Proyecto "${project.title}" eliminado por moderación.`,
      );
    } catch (err) {
      setModerationError(
        err instanceof Error
          ? err.message
          : 'No se pudo eliminar el proyecto.',
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-violet-500/40 bg-violet-500/15 text-violet-300 shadow-[0_0_16px_rgb(168_85_247_/_0.2)]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
              Panel de Administración
            </h1>
            <p className="text-sm text-zinc-300 sm:text-base">
              Métricas rápidas y moderación de proyectos de la comunidad
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={retry}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-cyan-400/50 hover:text-cyan-300 disabled:opacity-50 sm:text-sm cursor-pointer"
          >
            <RefreshCw
              className={['h-4 w-4', isLoading ? 'animate-spin' : ''].join(' ')}
            />
            <span>Actualizar</span>
          </button>
          <RoleBadge role={currentUser.role} />
        </div>
      </header>

      {isLoading ? (
        <LoadingState message="Cargando métricas y cola de moderación..." />
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : overview ? (
        <>
          {overview.fallbackNotices.length > 0 && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 sm:text-sm">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <div className="space-y-0.5">
                {overview.fallbackNotices.map((notice) => (
                  <p key={notice}>{notice}</p>
                ))}
              </div>
            </div>
          )}

          {/* Métricas rápidas */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="daw-panel space-y-1.5 p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-zinc-300 uppercase">
                <span>Proyectos</span>
                <FolderCode className="h-4 w-4 text-cyan-400" />
              </div>
              <p className="font-mono text-2xl font-bold text-zinc-100">
                {projects.length}
              </p>
              <p className="text-xs text-zinc-400">Publicados en comunidad</p>
            </div>

            <div className="daw-panel space-y-1.5 p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-zinc-300 uppercase">
                <span>Likes totales</span>
                <Heart className="h-4 w-4 text-rose-400" />
              </div>
              <p className="font-mono text-2xl font-bold text-zinc-100">
                {totalLikes}
              </p>
              <p className="text-xs text-zinc-400">Interacciones en tracks</p>
            </div>

            <div className="daw-panel space-y-1.5 p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-zinc-300 uppercase">
                <span>Tutoriales</span>
                <BookOpen className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="font-mono text-2xl font-bold text-zinc-100">
                {overview.tutorialsCount}
              </p>
              <p className="text-xs text-zinc-400">Lecciones disponibles</p>
            </div>

            <div className="daw-panel space-y-1.5 p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-zinc-300 uppercase">
                <span>Code Jams</span>
                <Zap className="h-4 w-4 text-violet-400" />
              </div>
              <p className="font-mono text-2xl font-bold text-zinc-100">
                {overview.jamsCount ?? '—'}
              </p>
              <p className="text-xs text-zinc-400">
                {overview.jamsCount === null
                  ? 'Sin datos en vivo'
                  : 'Eventos registrados'}
              </p>
            </div>
          </div>

          {moderationError && (
            <div
              role="alert"
              className="flex items-center justify-between gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-200"
            >
              <span>{moderationError}</span>
              <button
                type="button"
                onClick={() => setModerationError(null)}
                aria-label="Cerrar aviso de error"
                className="rounded p-1 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {moderationSuccess && (
            <div
              role="status"
              className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-200"
            >
              <span className="inline-flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-400" />
                <span>{moderationSuccess}</span>
              </span>
              <button
                type="button"
                onClick={() => setModerationSuccess(null)}
                aria-label="Cerrar aviso de confirmación"
                className="rounded p-1 text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Panel de moderación de proyectos */}
          <div className="daw-panel space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-zinc-100">
                  Moderación de proyectos
                </h2>
                <p className="text-sm text-zinc-300">
                  Revisa, abre en Estudio o elimina tracks de la comunidad
                </p>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filtrar por título o autor..."
                  aria-label="Filtrar proyectos para moderación"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 py-2 pr-3 pl-9 text-sm text-zinc-100 placeholder:text-zinc-400 focus:border-violet-400 focus:outline-none"
                />
              </div>
            </div>

            {filteredProjects.length === 0 ? (
              <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-8 text-center text-sm text-zinc-300">
                {projects.length === 0
                  ? 'No hay proyectos publicados para moderar.'
                  : 'Ningún proyecto coincide con tu búsqueda.'}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredProjects.map((project) => {
                  const isConfirming = confirmDeleteId === project.id;
                  const isDeleting = deletingId === project.id;
                  const allowDelete = canDeleteProject(currentUser, project);

                  return (
                    <article
                      key={project.id}
                      className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-950/85 p-4 transition-colors hover:border-zinc-700"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <h3 className="truncate text-base font-semibold text-zinc-100">
                            {project.title}
                          </h3>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-300">
                            <span>
                              Autor:{' '}
                              <span className="font-medium text-zinc-100">
                                {project.authorName}
                              </span>
                            </span>
                            <span className="inline-flex items-center gap-1 font-mono text-cyan-300">
                              <Gauge className="h-3.5 w-3.5" />
                              {project.bpm} BPM
                            </span>
                            <span className="inline-flex items-center gap-1 text-rose-300">
                              <Heart className="h-3.5 w-3.5" />
                              {project.likes}
                            </span>
                            <span className="inline-flex items-center gap-1 text-zinc-400">
                              <Calendar className="h-3.5 w-3.5" />
                              {formatDisplayDate(project.createdAt)}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenInStudio(project)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20 cursor-pointer"
                          >
                            <span>Abrir en Estudio</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>

                          {allowDelete && !isConfirming && (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(project.id)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-rose-500/50 hover:bg-rose-500/15 hover:text-rose-200 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Eliminar</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <pre className="max-h-24 overflow-hidden rounded-lg border border-zinc-800/80 bg-zinc-950 p-2.5 font-mono text-xs text-zinc-300">
                        <code>{project.code}</code>
                      </pre>

                      {isConfirming && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs">
                          <span className="font-medium text-rose-200">
                            ¿Confirmas eliminar &ldquo;{project.title}&rdquo; de{' '}
                            {project.authorName}?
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
                              onClick={() => void handleDeleteProject(project)}
                              className="rounded border border-rose-500/50 bg-rose-500/20 px-2.5 py-1 font-semibold text-rose-200 hover:bg-rose-500/30 disabled:opacity-50 cursor-pointer"
                            >
                              {isDeleting ? 'Eliminando...' : 'Confirmar'}
                            </button>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Accesos de apoyo */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <article className="daw-panel space-y-3 p-5">
              <div className="flex items-center gap-2.5">
                <BookOpen className="h-5 w-5 text-cyan-400" />
                <h2 className="text-base font-semibold text-zinc-100">
                  Gestión de Tutoriales
                </h2>
              </div>
              <p className="text-sm leading-relaxed text-zinc-300">
                Visualiza el catálogo actual de lecciones. El CRUD completo se
                habilitará cuando el backend exponga endpoints administrativos
                dedicados.
              </p>
              <Link
                to="/tutorials"
                className="inline-flex items-center text-sm font-semibold text-cyan-300 hover:text-cyan-200"
              >
                Ir a Tutoriales →
              </Link>
            </article>

            <article className="daw-panel space-y-3 p-5">
              <div className="flex items-center gap-2.5">
                <Users className="h-5 w-5 text-violet-400" />
                <h2 className="text-base font-semibold text-zinc-100">
                  Vista pública de Comunidad
                </h2>
              </div>
              <p className="text-sm leading-relaxed text-zinc-300">
                También puedes editar, comentar o moderar directamente desde la
                pestaña pública de Comunidad y Code Jams.
              </p>
              <Link
                to="/community"
                className="inline-flex items-center text-sm font-semibold text-violet-300 hover:text-violet-200"
              >
                Ir a Comunidad →
              </Link>
            </article>
          </div>
        </>
      ) : null}
    </section>
  );
}
