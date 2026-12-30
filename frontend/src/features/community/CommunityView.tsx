import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  Check,
  Gauge,
  Heart,
  Loader2,
  MessageSquare,
  Pencil,
  Search,
  Send,
  Trash2,
  Trophy,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ErrorState, LoadingState } from '../../components/ui';
import { codevibeApi } from '../../services';
import type {
  CodeJam,
  ProjectComment,
  RankingEntry,
} from '../../services/codevibeApi';
import { MAX_BPM, MIN_BPM, useAppStore } from '../../store/useAppStore';
import type { Project } from '../../types';
import { formatDisplayDate } from '../../utils/formatDate';
import {
  canDeleteProject,
  canEditProject,
  canSaveOrLike,
} from '../../utils/permissions';

type CommunityTab = 'tracks' | 'jams' | 'ranking';
type SortOption = 'recent' | 'popular';

export function CommunityView() {
  const setCode = useAppStore((state) => state.setCode);
  const setBpm = useAppStore((state) => state.setBpm);
  const currentUser = useAppStore((state) => state.currentUser);
  const openAuthModal = useAppStore((state) => state.openAuthModal);
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<CommunityTab>('tracks');

  // --- Estado: Tracks (Comunidad) ---
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('recent');

  const [likedProjects, setLikedProjects] = useState<Record<string, boolean>>(
    {},
  );
  const [pendingLikes, setPendingLikes] = useState<Record<string, boolean>>({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // --- Estado: Edición inline ---
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBpm, setEditBpm] = useState(120);
  const [editCode, setEditCode] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // --- Estado: Comentarios ---
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentsByProject, setCommentsByProject] = useState<
    Record<string, ProjectComment[]>
  >({});
  const [loadingCommentsId, setLoadingCommentsId] = useState<string | null>(
    null,
  );
  const [newCommentText, setNewCommentText] = useState('');

  // --- Estado: Code Jams ---
  const [codeJams, setCodeJams] = useState<CodeJam[]>([]);
  const [isLoadingJams, setIsLoadingJams] = useState(false);
  const [selectedJam, setSelectedJam] = useState<CodeJam | null>(null);
  const [myProjects, setMyProjects] = useState<Project[]>([]);
  const [isLoadingMyProjects, setIsLoadingMyProjects] = useState(false);
  const [myProjectsError, setMyProjectsError] = useState<string | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [isSubmittingJam, setIsSubmittingJam] = useState(false);
  const [jamSubmitError, setJamSubmitError] = useState<string | null>(null);

  // --- Estado: Ranking ---
  const [ranking, setRanking] = useState<RankingEntry[]>([]);
  const [creatorsRanking, setCreatorsRanking] = useState<RankingEntry[]>([]);
  const [isLoadingRanking, setIsLoadingRanking] = useState(false);

  const allowLike = canSaveOrLike(currentUser);

  const loadProjects = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await codevibeApi.getCommunityProjects({
        search: searchQuery.trim() || undefined,
        sort: sortBy,
      });
      setProjects(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos cargar los proyectos de la comunidad.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadProjects();
    }, 200);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, sortBy]);

  const handleTabChange = (nextTab: CommunityTab) => {
    setActiveTab(nextTab);
    if (nextTab === 'jams') {
      setIsLoadingJams(true);
    } else if (nextTab === 'ranking') {
      setIsLoadingRanking(true);
    }
  };

  useEffect(() => {
    let isCancelled = false;

    if (activeTab === 'jams') {
      codevibeApi
        .getCodeJams()
        .then((items) => {
          if (!isCancelled) setCodeJams(items);
        })
        .catch(() => {
          if (!isCancelled) setCodeJams([]);
        })
        .finally(() => {
          if (!isCancelled) setIsLoadingJams(false);
        });
    } else if (activeTab === 'ranking') {
      Promise.all([
        codevibeApi.getRanking().catch(() => []),
        codevibeApi.getCreatorsRanking().catch(() => []),
      ])
        .then(([globalRank, creatorsRank]) => {
          if (!isCancelled) {
            setRanking(globalRank);
            setCreatorsRanking(creatorsRank);
          }
        })
        .finally(() => {
          if (!isCancelled) setIsLoadingRanking(false);
        });
    }

    return () => {
      isCancelled = true;
    };
  }, [activeTab]);

  useEffect(() => {
    if (!selectedJam) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmittingJam) {
        setSelectedJam(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedJam, isSubmittingJam]);

  const handleOpenJamModal = async (jam: CodeJam) => {
    setActionError(null);
    setActionSuccess(null);

    if (!allowLike) {
      setActionError('Inicia sesión para participar en un Code Jam.');
      return;
    }

    setSelectedJam(jam);
    setMyProjects([]);
    setSelectedProjectId('');
    setMyProjectsError(null);
    setJamSubmitError(null);
    setIsLoadingMyProjects(true);

    try {
      const ownedProjects = await codevibeApi.getMyProjects();
      setMyProjects(ownedProjects);
      if (ownedProjects.length > 0) {
        setSelectedProjectId(ownedProjects[0].id);
      }
    } catch (err) {
      setMyProjectsError(
        err instanceof Error
          ? err.message
          : 'No pudimos cargar tus proyectos.',
      );
    } finally {
      setIsLoadingMyProjects(false);
    }
  };

  const handleCloseJamModal = () => {
    if (isSubmittingJam) return;
    setSelectedJam(null);
    setMyProjectsError(null);
    setJamSubmitError(null);
  };

  const handleSubmitToJam = async () => {
    if (!selectedJam || !selectedProjectId || isSubmittingJam) return;

    setIsSubmittingJam(true);
    setJamSubmitError(null);

    try {
      await codevibeApi.submitToCodeJam(selectedJam.id, {
        projectId: selectedProjectId,
      });
      const submittedProject = myProjects.find(
        (item) => item.id === selectedProjectId,
      );
      setActionSuccess(
        submittedProject
          ? `Track "${submittedProject.title}" enviado a "${selectedJam.title}".`
          : `Track enviado correctamente a "${selectedJam.title}".`,
      );
      setCodeJams((prev) =>
        prev.map((item) =>
          item.id === selectedJam.id &&
          typeof item.participantsCount === 'number'
            ? { ...item, participantsCount: item.participantsCount + 1 }
            : item,
        ),
      );
      setSelectedJam(null);
    } catch (err) {
      setJamSubmitError(
        err instanceof Error
          ? err.message
          : 'No se pudo enviar tu track al Code Jam.',
      );
    } finally {
      setIsSubmittingJam(false);
    }
  };

  const handleLoadInStudio = (code: string, bpm: number) => {
    setCode(code);
    setBpm(Math.min(MAX_BPM, Math.max(MIN_BPM, bpm)));
    navigate('/studio');
  };

  const handleToggleLike = async (projectId: string) => {
    if (!allowLike) {
      setActionError('Inicia sesión para dar like a los tracks.');
      return;
    }
    if (pendingLikes[projectId]) return;

    setActionError(null);
    setPendingLikes((prev) => ({ ...prev, [projectId]: true }));
    try {
      const result = await codevibeApi.toggleProjectLike(projectId);
      setLikedProjects((prev) => ({ ...prev, [projectId]: !prev[projectId] }));
      setProjects((prev) =>
        prev
          ? prev.map((p) =>
              p.id === projectId ? { ...p, likes: result.likes } : p,
            )
          : prev,
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'No se pudo actualizar el like.',
      );
    } finally {
      setPendingLikes((prev) => ({ ...prev, [projectId]: false }));
    }
  };

  const startEditing = (project: Project) => {
    setEditingId(project.id);
    setEditTitle(project.title);
    setEditBpm(project.bpm);
    setEditCode(project.code);
    setActionError(null);
  };

  const handleSaveEdit = async (projectId: string) => {
    if (!editTitle.trim()) return;
    setIsSavingEdit(true);
    setActionError(null);
    try {
      const updated = await codevibeApi.updateProject(projectId, {
        title: editTitle.trim(),
        bpm: Math.min(MAX_BPM, Math.max(MIN_BPM, Number(editBpm) || 120)),
        code: editCode,
      });
      setProjects((prev) =>
        prev ? prev.map((p) => (p.id === projectId ? updated : p)) : prev,
      );
      setEditingId(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Error al guardar cambios.',
      );
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDelete = async (projectId: string) => {
    setActionError(null);
    try {
      await codevibeApi.deleteProject(projectId);
      setProjects((prev) =>
        prev ? prev.filter((p) => p.id !== projectId) : prev,
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Error al eliminar el proyecto.',
      );
    }
  };

  const handleToggleComments = async (projectId: string) => {
    if (openCommentsId === projectId) {
      setOpenCommentsId(null);
      return;
    }
    setOpenCommentsId(projectId);
    setLoadingCommentsId(projectId);
    try {
      const list = await codevibeApi.getProjectComments(projectId);
      setCommentsByProject((prev) => ({ ...prev, [projectId]: list }));
    } catch {
      setCommentsByProject((prev) => ({ ...prev, [projectId]: [] }));
    } finally {
      setLoadingCommentsId(null);
    }
  };

  const handleAddComment = async (projectId: string) => {
    if (!allowLike) {
      setActionError('Inicia sesión para comentar proyectos.');
      return;
    }
    const content = newCommentText.trim();
    if (!content) return;

    setActionError(null);
    try {
      const created = await codevibeApi.createProjectComment(projectId, content);
      setCommentsByProject((prev) => ({
        ...prev,
        [projectId]: [...(prev[projectId] ?? []), created],
      }));
      setNewCommentText('');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'No se pudo enviar el comentario.',
      );
    }
  };

  const handleDeleteComment = async (projectId: string, commentId: string) => {
    try {
      await codevibeApi.deleteProjectComment(commentId);
      setCommentsByProject((prev) => ({
        ...prev,
        [projectId]: (prev[projectId] ?? []).filter((c) => c.id !== commentId),
      }));
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'No se pudo eliminar el comentario.',
      );
    }
  };

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-1 flex items-center gap-2 text-emerald-400">
            <Users className="h-5 w-5" />
            <span className="text-xs font-semibold tracking-wider uppercase">
              Comunidad CodeVibe
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
            Explora tracks, Code Jams y Ranking
          </h1>
        </div>

        <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900/80 p-1">
          {(
            [
              { id: 'tracks', label: 'Tracks', icon: Users },
              { id: 'jams', label: 'Code Jams', icon: Zap },
              { id: 'ranking', label: 'Ranking', icon: Trophy },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => handleTabChange(id)}
              className={[
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all sm:text-sm cursor-pointer',
                activeTab === id
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'text-zinc-400 hover:text-zinc-200',
              ].join(' ')}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </header>

      {actionError && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-200">
          <span>{actionError}</span>
          <div className="flex items-center gap-2">
            {!allowLike && (
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="rounded-lg border border-cyan-400/45 bg-cyan-400/15 px-2.5 py-1 text-xs font-semibold text-cyan-200 hover:bg-cyan-400/25 cursor-pointer"
              >
                Iniciar sesión
              </button>
            )}
            <button
              type="button"
              onClick={() => setActionError(null)}
              aria-label="Cerrar aviso"
              className="text-rose-300 hover:text-rose-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {actionSuccess && (
        <div
          role="status"
          className="flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-200"
        >
          <span className="inline-flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{actionSuccess}</span>
          </span>
          <button
            type="button"
            onClick={() => setActionSuccess(null)}
            aria-label="Cerrar mensaje de confirmación"
            className="text-emerald-300 hover:text-emerald-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ---------------- TAB: TRACKS ---------------- */}
      {activeTab === 'tracks' && (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por título o autor..."
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900/90 py-2 pr-3 pl-9 text-sm text-zinc-100 placeholder-zinc-500 outline-none focus:border-emerald-500/60"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSortBy('recent')}
                className={[
                  'rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer',
                  sortBy === 'recent'
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200',
                ].join(' ')}
              >
                Recientes
              </button>
              <button
                type="button"
                onClick={() => setSortBy('popular')}
                className={[
                  'rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer',
                  sortBy === 'popular'
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200',
                ].join(' ')}
              >
                Populares
              </button>
            </div>
          </div>

          {isLoading ? (
            <LoadingState message="Cargando tracks de la comunidad..." />
          ) : error ? (
            <ErrorState message={error} onRetry={() => void loadProjects()} />
          ) : !projects || projects.length === 0 ? (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-10 text-center text-sm text-zinc-400">
              No se encontraron tracks con ese filtro.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {projects.map((project) => {
                const isEditing = editingId === project.id;
                const isLiked = Boolean(likedProjects[project.id]);
                const canEdit = canEditProject(currentUser, project);
                const canDelete = canDeleteProject(currentUser, project);
                const commentsOpen = openCommentsId === project.id;
                const projectComments = commentsByProject[project.id] ?? [];

                return (
                  <article
                    key={project.id}
                    className="flex flex-col gap-4 rounded-2xl border border-zinc-800/90 bg-zinc-900/75 p-5 transition-colors hover:border-zinc-700"
                  >
                    {isEditing ? (
                      <div className="flex flex-col gap-3">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-zinc-100 outline-none focus:border-emerald-500"
                        />
                        <div className="flex items-center gap-2">
                          <label className="text-xs text-zinc-400">BPM</label>
                          <input
                            type="number"
                            min={MIN_BPM}
                            max={MAX_BPM}
                            value={editBpm}
                            onChange={(e) => setEditBpm(Number(e.target.value))}
                            className="w-24 rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100 outline-none focus:border-emerald-500"
                          />
                        </div>
                        <textarea
                          rows={4}
                          value={editCode}
                          onChange={(e) => setEditCode(e.target.value)}
                          className="rounded-lg border border-zinc-700 bg-zinc-950 p-2.5 font-mono text-xs text-emerald-300 outline-none focus:border-emerald-500"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" /> Cancelar
                          </button>
                          <button
                            type="button"
                            disabled={isSavingEdit}
                            onClick={() => void handleSaveEdit(project.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/30 cursor-pointer disabled:opacity-60"
                          >
                            <Check className="h-3.5 w-3.5" /> Guardar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h2 className="text-lg font-semibold text-zinc-100">
                              {project.title}
                            </h2>
                            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-zinc-400">
                              <span>por {project.authorName}</span>
                              <span className="inline-flex items-center gap-1">
                                <Gauge className="h-3.5 w-3.5 text-emerald-400" />
                                {project.bpm} BPM
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5" />
                                {formatDisplayDate(project.createdAt)}
                              </span>
                            </div>
                          </div>

                          {(canEdit || canDelete) && (
                            <div className="flex items-center gap-1">
                              {canEdit && (
                                <button
                                  type="button"
                                  title="Editar proyecto"
                                  onClick={() => startEditing(project)}
                                  className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 cursor-pointer"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  type="button"
                                  title="Eliminar proyecto"
                                  onClick={() => void handleDelete(project.id)}
                                  className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        <pre className="max-h-36 overflow-auto rounded-xl border border-zinc-800/80 bg-zinc-950/90 p-3 font-mono text-xs text-emerald-300">
                          {project.code}
                        </pre>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={Boolean(pendingLikes[project.id])}
                              onClick={() => void handleToggleLike(project.id)}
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
                                void handleToggleComments(project.id)
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-zinc-600 hover:text-zinc-100 sm:text-sm cursor-pointer"
                            >
                              <MessageSquare className="h-4 w-4" />
                              <span>Comentarios</span>
                            </button>
                          </div>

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

                        {commentsOpen && (
                          <div className="mt-2 flex flex-col gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
                            {loadingCommentsId === project.id ? (
                              <p className="text-xs text-zinc-500">
                                Cargando comentarios...
                              </p>
                            ) : projectComments.length === 0 ? (
                              <p className="text-xs text-zinc-500">
                                Aún no hay comentarios. ¡Sé el primero!
                              </p>
                            ) : (
                              <ul className="flex flex-col gap-2">
                                {projectComments.map((c) => (
                                  <li
                                    key={c.id}
                                    className="flex items-start justify-between gap-2 rounded-lg bg-zinc-900/80 px-2.5 py-1.5 text-xs"
                                  >
                                    <div>
                                      <span className="font-semibold text-zinc-200">
                                        {c.authorName}:{' '}
                                      </span>
                                      <span className="text-zinc-300">
                                        {c.content}
                                      </span>
                                    </div>
                                    {(currentUser?.id === c.authorId ||
                                      currentUser?.role === 'admin') && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void handleDeleteComment(
                                            project.id,
                                            c.id,
                                          )
                                        }
                                        className="text-zinc-500 hover:text-rose-300 cursor-pointer"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    )}
                                  </li>
                                ))}
                              </ul>
                            )}

                            <div className="flex items-center gap-2 pt-1">
                              <input
                                type="text"
                                value={newCommentText}
                                onChange={(e) =>
                                  setNewCommentText(e.target.value)
                                }
                                placeholder={
                                  allowLike
                                    ? 'Escribe un comentario...'
                                    : 'Inicia sesión para comentar'
                                }
                                disabled={!allowLike}
                                className="flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-emerald-500/60 disabled:opacity-60"
                              />
                              <button
                                type="button"
                                disabled={!allowLike || !newCommentText.trim()}
                                onClick={() =>
                                  void handleAddComment(project.id)
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/30 cursor-pointer disabled:opacity-50"
                              >
                                <Send className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ---------------- TAB: CODE JAMS ---------------- */}
      {activeTab === 'jams' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {isLoadingJams ? (
            <LoadingState message="Cargando Code Jams..." />
          ) : codeJams.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-zinc-800 bg-zinc-900/50 p-10 text-center text-sm text-zinc-400">
              No hay Code Jams activos todavía (o se habilitarán al conectar el
              CORS de Render).
            </div>
          ) : (
            codeJams.map((jam) => (
              <article
                key={jam.id}
                className="flex flex-col gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/75 p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-zinc-100">
                    {jam.title}
                  </h2>
                  {jam.status && (
                    <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300 uppercase">
                      {jam.status}
                    </span>
                  )}
                </div>
                <p className="text-sm text-zinc-400">{jam.description}</p>
                <div className="mt-auto flex items-center justify-between text-xs text-zinc-500">
                  <span>{jam.theme ? `Tema: ${jam.theme}` : 'Tema libre'}</span>
                  {typeof jam.participantsCount === 'number' && (
                    <span>{jam.participantsCount} participantes</span>
                  )}
                </div>

                {jam.status !== 'finished' && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => void handleOpenJamModal(jam)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/45 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300 transition-all hover:border-emerald-400/70 hover:bg-emerald-500/20 hover:shadow-[0_0_14px_rgb(16_185_129_/_0.2)] sm:text-sm cursor-pointer"
                    >
                      <Zap className="h-4 w-4" />
                      <span>Participar / Enviar Track</span>
                    </button>
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      )}

      {/* ---------------- TAB: RANKING ---------------- */}
      {activeTab === 'ranking' && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {isLoadingRanking ? (
            <LoadingState message="Cargando ranking..." />
          ) : (
            <>
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-5">
                <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-zinc-100">
                  <Trophy className="h-4 w-4 text-amber-400" /> Top General
                </h2>
                {ranking.length === 0 ? (
                  <p className="text-sm text-zinc-500">
                    Sin datos de ranking disponibles por ahora.
                  </p>
                ) : (
                  <ol className="flex flex-col gap-2">
                    {ranking.map((entry, idx) => (
                      <li
                        key={entry.userId}
                        className="flex items-center justify-between rounded-lg bg-zinc-950/70 px-3 py-2 text-sm"
                      >
                        <span className="text-zinc-200">
                          <span className="mr-2 font-mono text-amber-400">
                            #{entry.rank ?? idx + 1}
                          </span>
                          {entry.username}
                        </span>
                        <span className="font-mono text-xs text-emerald-300">
                          {entry.xp ?? 0} XP
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-5">
                <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-zinc-100">
                  <Heart className="h-4 w-4 text-rose-400" /> Top Creadores
                </h2>
                {creatorsRanking.length === 0 ? (
                  <p className="text-sm text-zinc-500">
                    Sin datos de creadores disponibles por ahora.
                  </p>
                ) : (
                  <ol className="flex flex-col gap-2">
                    {creatorsRanking.map((entry, idx) => (
                      <li
                        key={entry.userId}
                        className="flex items-center justify-between rounded-lg bg-zinc-950/70 px-3 py-2 text-sm"
                      >
                        <span className="text-zinc-200">
                          <span className="mr-2 font-mono text-rose-400">
                            #{entry.rank ?? idx + 1}
                          </span>
                          {entry.username}
                        </span>
                        <span className="font-mono text-xs text-zinc-300">
                          {entry.likesCount ?? 0} likes
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* ---------------- MODAL: ENVIAR TRACK A CODE JAM ---------------- */}
      {selectedJam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="jam-submit-modal-title"
            className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl shadow-black/70"
          >
            <div className="flex items-start justify-between gap-3 border-b border-zinc-800 pb-4">
              <div>
                <p className="text-xs font-semibold tracking-wider text-emerald-400 uppercase">
                  Participar en Code Jam
                </p>
                <h2
                  id="jam-submit-modal-title"
                  className="mt-0.5 text-lg font-bold text-zinc-100"
                >
                  {selectedJam.title}
                </h2>
                {selectedJam.theme && (
                  <p className="mt-0.5 text-xs text-zinc-400">
                    Tema: {selectedJam.theme}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleCloseJamModal}
                disabled={isSubmittingJam}
                aria-label="Cerrar modal"
                className="rounded-lg border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100 disabled:opacity-50 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {isLoadingMyProjects ? (
                <div className="flex items-center justify-center gap-2.5 py-6 text-sm text-zinc-300">
                  <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                  <span>Cargando tus proyectos...</span>
                </div>
              ) : myProjectsError ? (
                <div className="space-y-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
                  <p>{myProjectsError}</p>
                  <button
                    type="button"
                    onClick={() => void handleOpenJamModal(selectedJam)}
                    className="rounded-lg border border-rose-400/50 bg-rose-500/20 px-3 py-1.5 text-xs font-semibold text-rose-100 hover:bg-rose-500/30 cursor-pointer"
                  >
                    Reintentar
                  </button>
                </div>
              ) : myProjects.length === 0 ? (
                <div className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-950/80 p-4 text-center">
                  <p className="text-sm text-zinc-300">
                    Aún no tienes proyectos guardados. Crea y guarda un track en
                    el Estudio para enviarlo a este Code Jam.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedJam(null);
                      navigate('/studio');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/25 cursor-pointer"
                  >
                    <span>Ir al Estudio</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <label
                      htmlFor="jam-project-select"
                      className="block text-sm font-medium text-zinc-200"
                    >
                      Elige el proyecto que deseas enviar
                    </label>
                    <select
                      id="jam-project-select"
                      value={selectedProjectId}
                      onChange={(e) => setSelectedProjectId(e.target.value)}
                      disabled={isSubmittingJam}
                      className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 outline-none focus:border-emerald-500 disabled:opacity-60"
                    >
                      {myProjects.map((project) => (
                        <option key={project.id} value={project.id}>
                          {project.title} ({project.bpm} BPM)
                        </option>
                      ))}
                    </select>
                  </div>

                  {jamSubmitError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
                    >
                      {jamSubmitError}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={handleCloseJamModal}
                      disabled={isSubmittingJam}
                      className="rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-2 text-xs font-medium text-zinc-300 hover:text-zinc-100 disabled:opacity-50 sm:text-sm cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={isSubmittingJam || !selectedProjectId}
                      onClick={() => void handleSubmitToJam()}
                      className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/50 bg-emerald-500/20 px-4 py-2 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/30 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm cursor-pointer"
                    >
                      {isSubmittingJam ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Enviando...</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" />
                          <span>Enviar Track</span>
                        </>
                      )}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
