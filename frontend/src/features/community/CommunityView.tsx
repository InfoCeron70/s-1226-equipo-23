import { useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  Check,
  Gauge,
  Heart,
  Pencil,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ErrorState, LoadingState } from '../../components/ui';
import { useAsyncData } from '../../hooks/useAsyncData';
import { codevibeApi } from '../../services';
import { MAX_BPM, MIN_BPM, useAppStore } from '../../store/useAppStore';
import type { Project } from '../../types';
import { formatDisplayDate } from '../../utils/formatDate';
import {
  canDeleteProject,
  canEditProject,
  canSaveOrLike,
} from '../../utils/permissions';

export function CommunityView() {
  const setCode = useAppStore((state) => state.setCode);
  const setBpm = useAppStore((state) => state.setBpm);
  const currentUser = useAppStore((state) => state.currentUser);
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
  const [actionError, setActionError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBpm, setEditBpm] = useState(120);
  const [editCode, setEditCode] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const projectList = projects ?? [];
  const allowLike = canSaveOrLike(currentUser);

  const handleToggleLike = async (project: Project) => {
    if (!allowLike) {
      setActionError(
        'Inicia sesión como Creador o Admin para dar like a proyectos.',
      );
      return;
    }
    if (pendingLikes[project.id]) return;

    const wasLiked = Boolean(likedProjects[project.id]);
    const previousLikes = project.likes;

    setActionError(null);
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
      setActionError(
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar el like del proyecto.',
      );
    } finally {
      setPendingLikes((prev) => ({ ...prev, [project.id]: false }));
    }
  };

  const handleStartEdit = (project: Project) => {
    setActionError(null);
    setConfirmDeleteId(null);
    setEditingId(project.id);
    setEditTitle(project.title);
    setEditBpm(project.bpm);
    setEditCode(project.code);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
  };

  const handleSaveEdit = async (projectId: string) => {
    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle || isSavingEdit) return;

    const clampedBpm = Math.min(
      MAX_BPM,
      Math.max(MIN_BPM, Math.round(Number.isFinite(editBpm) ? editBpm : 120)),
    );

    setActionError(null);
    setIsSavingEdit(true);

    try {
      const updated = await codevibeApi.updateProject(projectId, {
        title: trimmedTitle,
        bpm: clampedBpm,
        code: editCode,
      });
      setProjects((prev) =>
        prev
          ? prev.map((item) => (item.id === projectId ? updated : item))
          : null,
      );
      setEditingId(null);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'No se pudieron guardar los cambios del proyecto.',
      );
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleConfirmDelete = async (projectId: string) => {
    if (deletingId) return;

    setActionError(null);
    setDeletingId(projectId);

    try {
      await codevibeApi.deleteProject(projectId);
      setProjects((prev) =>
        prev ? prev.filter((item) => item.id !== projectId) : null,
      );
      setConfirmDeleteId(null);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'No se pudo eliminar el proyecto.',
      );
    } finally {
      setDeletingId(null);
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

      {actionError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            aria-label="Cerrar aviso"
            className="rounded p-1 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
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
            const canEdit = canEditProject(currentUser, project);
            const canDelete = canDeleteProject(currentUser, project);
            const isEditing = editingId === project.id;
            const isConfirmingDelete = confirmDeleteId === project.id;
            const isDeleting = deletingId === project.id;

            return (
              <article
                key={project.id}
                className="daw-panel flex flex-col justify-between gap-4 p-5 transition-colors hover:border-zinc-600"
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold tracking-wider text-cyan-300 uppercase">
                        Editando proyecto
                      </span>
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        aria-label="Cancelar edición"
                        className="rounded p-1 text-zinc-400 hover:text-zinc-100 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor={`edit-title-${project.id}`}
                        className="text-xs font-medium text-zinc-300"
                      >
                        Título
                      </label>
                      <input
                        id={`edit-title-${project.id}`}
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-zinc-100 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor={`edit-bpm-${project.id}`}
                        className="text-xs font-medium text-zinc-300"
                      >
                        BPM ({MIN_BPM}–{MAX_BPM})
                      </label>
                      <input
                        id={`edit-bpm-${project.id}`}
                        type="number"
                        min={MIN_BPM}
                        max={MAX_BPM}
                        value={editBpm}
                        onChange={(e) => setEditBpm(Number(e.target.value))}
                        className="w-28 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 font-mono text-sm text-cyan-300 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor={`edit-code-${project.id}`}
                        className="text-xs font-medium text-zinc-300"
                      >
                        Código
                      </label>
                      <textarea
                        id={`edit-code-${project.id}`}
                        rows={4}
                        value={editCode}
                        onChange={(e) => setEditCode(e.target.value)}
                        spellCheck={false}
                        className="w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2.5 font-mono text-xs leading-5 text-zinc-100 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-zinc-100 cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        disabled={!editTitle.trim() || isSavingEdit}
                        onClick={() => void handleSaveEdit(project.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50 cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>{isSavingEdit ? 'Guardando...' : 'Guardar'}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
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

                      {/* Fecha + acciones RBAC (Editar / Eliminar) */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm text-zinc-400">
                          <Calendar className="h-4 w-4 text-zinc-400" />
                          <span>{formatDisplayDate(project.createdAt)}</span>
                        </div>

                        {(canEdit || canDelete) && (
                          <div className="flex items-center gap-1.5">
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => handleStartEdit(project)}
                                aria-label={`Editar ${project.title}`}
                                className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs font-medium text-zinc-200 transition-colors hover:border-cyan-400/50 hover:text-cyan-300 cursor-pointer"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                <span>Editar</span>
                              </button>
                            )}

                            {canDelete && !isConfirmingDelete && (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(project.id)}
                                aria-label={`Eliminar ${project.title}`}
                                className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs font-medium text-zinc-200 transition-colors hover:border-rose-500/50 hover:text-rose-300 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Eliminar</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {isConfirmingDelete && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs">
                          <span className="font-medium text-rose-200">
                            ¿Eliminar este proyecto?
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded border border-zinc-700 bg-zinc-950 px-2 py-1 font-medium text-zinc-300 hover:text-zinc-100 cursor-pointer"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => void handleConfirmDelete(project.id)}
                              className="rounded border border-rose-500/50 bg-rose-500/20 px-2 py-1 font-semibold text-rose-200 hover:bg-rose-500/30 disabled:opacity-50 cursor-pointer"
                            >
                              {isDeleting ? 'Eliminando...' : 'Confirmar'}
                            </button>
                          </div>
                        </div>
                      )}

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
                        title={
                          allowLike
                            ? 'Dar like al proyecto'
                            : 'Inicia sesión para dar like'
                        }
                        className={[
                          'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all sm:text-sm cursor-pointer disabled:cursor-wait disabled:opacity-70',
                          !allowLike
                            ? 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700'
                            : isLiked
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
                        onClick={() =>
                          handleLoadInStudio(project.code, project.bpm)
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-300 transition-all hover:border-emerald-400/70 hover:bg-emerald-500/20 hover:shadow-[0_0_14px_rgb(16_185_129_/_0.2)] sm:text-sm cursor-pointer"
                      >
                        <span>Cargar en Estudio</span>
                        <ArrowUpRight className="h-4 w-4" />
                      </button>
                    </div>
                  </>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
