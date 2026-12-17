import { useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  Gauge,
  Heart,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ErrorState, LoadingState } from '../../components/ui';
import { useAsyncData } from '../../hooks/useAsyncData';
import { codevibeApi } from '../../services';
import { useAppStore } from '../../store/useAppStore';
import type { Project } from '../../types';
import { formatDisplayDate } from '../../utils/formatDate';

export function CommunityView() {
  const setCode = useAppStore((state) => state.setCode);
  const setBpm = useAppStore((state) => state.setBpm);
  const navigate = useNavigate();

  const {
    data: projects,
    setData: setProjects,
    isLoading,
    error,
    retry,
  } = useAsyncData(codevibeApi.getProjects);

  const [likedProjects, setLikedProjects] = useState<Record<string, boolean>>({});
  const [pendingLikes, setPendingLikes] = useState<Record<string, boolean>>({});
  const [likeError, setLikeError] = useState<string | null>(null);

  const projectList = projects ?? [];

  const handleToggleLike = async (project: Project) => {
    if (pendingLikes[project.id]) return;

    const wasLiked = Boolean(likedProjects[project.id]);
    const previousLikes = project.likes;

    setLikeError(null);
    setPendingLikes((prev) => ({ ...prev, [project.id]: true }));
    setLikedProjects((prev) => ({ ...prev, [project.id]: !wasLiked }));
    setProjects((prev) =>
      prev
        ? prev.map((item) =>
            item.id === project.id
              ? {
                  ...item,
                  likes: Math.max(0, previousLikes + (wasLiked ? -1 : 1)),
                }
              : item,
          )
        : null,
    );

    try {
      const { likes } = await codevibeApi.toggleProjectLike(project.id);
      setProjects((prev) =>
        prev
          ? prev.map((item) =>
              item.id === project.id ? { ...item, likes } : item,
            )
          : null,
      );
    } catch (err) {
      setLikedProjects((prev) => ({ ...prev, [project.id]: wasLiked }));
      setProjects((prev) =>
        prev
          ? prev.map((item) =>
              item.id === project.id ? { ...item, likes: previousLikes } : item,
            )
          : null,
      );
      setLikeError(
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar el like del proyecto.',
      );
    } finally {
      setPendingLikes((prev) => ({ ...prev, [project.id]: false }));
    }
  };

  const handleLoadInStudio = (code: string, bpm: number) => {
    setCode(code);
    setBpm(bpm);
    navigate('/studio');
  };

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-400/10 text-cyan-400 shadow-[0_0_16px_rgb(34_211_238_/_0.15)]">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
              Comunidad · Code Jams
            </h1>
            <p className="text-sm text-zinc-300 sm:text-base">
              Descubre beats y sintetizadores compartidos para remezclar en el Estudio
            </p>
          </div>
        </div>

        {!isLoading && !error && (
          <span className="rounded-full border border-violet-500/40 bg-violet-500/15 px-4 py-1.5 text-sm font-medium text-violet-200">
            {projectList.length} proyectos activos
          </span>
        )}
      </header>

      {likeError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
        >
          {likeError}
        </div>
      )}

      {isLoading ? (
        <LoadingState message="Cargando proyectos de la comunidad..." />
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : projectList.length === 0 ? (
        <div className="daw-panel p-8 text-center text-sm text-zinc-300">
          Aún no hay proyectos publicados en la comunidad.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {projectList.map((project) => {
            const isLiked = Boolean(likedProjects[project.id]);
            const isPendingLike = Boolean(pendingLikes[project.id]);

            return (
              <article
                key={project.id}
                className="daw-panel flex flex-col justify-between gap-4 p-5 transition-colors hover:border-zinc-600"
              >
                <div className="space-y-3.5">
                  {/* Título, autor y BPM */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <h2 className="truncate text-base font-semibold text-zinc-100 sm:text-lg">
                        {project.title}
                      </h2>
                      <p className="text-sm text-zinc-400">
                        por{' '}
                        <span className="font-medium text-zinc-200">
                          {project.authorName}
                        </span>
                      </p>
                    </div>

                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-cyan-400/35 bg-cyan-400/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-cyan-300">
                      <Gauge className="h-3.5 w-3.5" />
                      {project.bpm} BPM
                    </span>
                  </div>

                  {/* Fecha */}
                  <div className="flex items-center gap-2 text-sm text-zinc-400">
                    <Calendar className="h-4 w-4 text-zinc-400" />
                    <span>{formatDisplayDate(project.createdAt)}</span>
                  </div>

                  {/* Vista previa corta de código */}
                  <pre className="max-h-28 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs leading-5 text-zinc-200">
                    <code>{project.code}</code>
                  </pre>
                </div>

                {/* Pie de tarjeta: Like y Cargar en Estudio */}
                <div className="flex items-center justify-between gap-3 border-t border-zinc-800/90 pt-3.5">
                  <button
                    type="button"
                    onClick={() => void handleToggleLike(project)}
                    disabled={isPendingLike}
                    aria-pressed={isLiked}
                    className={[
                      'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all sm:text-sm cursor-pointer disabled:cursor-wait disabled:opacity-70',
                      isLiked
                        ? 'border-rose-500/50 bg-rose-500/15 text-rose-300 shadow-[0_0_12px_rgb(244_63_94_/_0.18)]'
                        : 'border-zinc-700 bg-zinc-950 text-zinc-300 hover:border-zinc-600 hover:text-zinc-100',
                    ].join(' ')}
                  >
                    <Heart
                      className={[
                        'h-4 w-4',
                        isLiked ? 'fill-current' : '',
                      ].join(' ')}
                    />
                    <span className="font-mono">{project.likes}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleLoadInStudio(project.code, project.bpm)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-300 transition-all hover:border-emerald-400/70 hover:bg-emerald-500/20 hover:shadow-[0_0_14px_rgb(16_185_129_/_0.2)] sm:text-sm cursor-pointer"
                  >
                    <span>Cargar en Estudio</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
