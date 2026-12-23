import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ErrorState, LoadingState } from '../../components/ui';
import { useAsyncData } from '../../hooks/useAsyncData';
import { codevibeApi } from '../../services';
import { useAppStore } from '../../store/useAppStore';
import type { TutorialDifficulty } from '../../types';
import { canManageTutorials } from '../../utils/permissions';

const DIFFICULTY_STYLES: Record<
  TutorialDifficulty,
  { label: string; className: string }
> = {
  beginner: {
    label: 'Principiante',
    className: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  },
  intermediate: {
    label: 'Intermedio',
    className: 'border-cyan-400/40 bg-cyan-400/15 text-cyan-300',
  },
  advanced: {
    label: 'Avanzado',
    className: 'border-violet-500/40 bg-violet-500/15 text-violet-200',
  },
};

export function TutorialsView() {
  const setCode = useAppStore((state) => state.setCode);
  const currentUser = useAppStore((state) => state.currentUser);
  const navigate = useNavigate();

  const {
    data: tutorials,
    isLoading,
    error,
    retry,
  } = useAsyncData(codevibeApi.getTutorials);

  const tutorialList = tutorials ?? [];
  const completedCount = tutorialList.filter((t) => t.completed).length;
  const canManage = canManageTutorials(currentUser);

  const handleOpenInStudio = (starterCode: string) => {
    setCode(starterCode);
    navigate('/studio');
  };

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-400/10 text-cyan-400 shadow-[0_0_16px_rgb(34_211_238_/_0.15)]">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
              Tutoriales
            </h1>
            <p className="text-sm text-zinc-300 sm:text-base">
              Lecciones interactivas de live coding musical para subir de nivel
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canManage && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/45 bg-violet-500/15 px-3.5 py-1.5 text-xs font-semibold text-violet-200 sm:text-sm">
              <ShieldCheck className="h-4 w-4 text-violet-300" />
              <span>Gestión Admin activa</span>
            </span>
          )}

          {!isLoading && !error && (
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-700 bg-zinc-900/90 px-4 py-1.5 text-sm font-medium text-zinc-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>
                {completedCount} de {tutorialList.length} completados
              </span>
            </div>
          )}
        </div>
      </header>

      {isLoading ? (
        <LoadingState message="Cargando tutoriales..." />
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : tutorialList.length === 0 ? (
        <div className="daw-panel p-8 text-center text-sm text-zinc-300">
          No hay tutoriales disponibles en este momento.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {tutorialList.map((tutorial) => {
            const difficulty = DIFFICULTY_STYLES[tutorial.difficulty];

            return (
              <article
                key={tutorial.id}
                className={[
                  'daw-panel flex flex-col justify-between gap-4 p-5 transition-colors hover:border-zinc-600',
                  tutorial.completed ? 'border-emerald-500/30' : '',
                ].join(' ')}
              >
                <div className="space-y-3.5">
                  {/* Badges de dificultad y estado */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={[
                        'rounded-md border px-2.5 py-0.5 text-xs font-semibold',
                        difficulty.className,
                      ].join(' ')}
                    >
                      {difficulty.label}
                    </span>

                    <span
                      className={[
                        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
                        tutorial.completed
                          ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                          : 'border-zinc-700 bg-zinc-950 text-zinc-300',
                      ].join(' ')}
                    >
                      {tutorial.completed ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Completado</span>
                        </>
                      ) : (
                        <>
                          <Clock className="h-3.5 w-3.5 text-zinc-400" />
                          <span>Pendiente</span>
                        </>
                      )}
                    </span>
                  </div>

                  {/* Título y descripción */}
                  <div className="space-y-2">
                    <h2 className="text-base font-semibold leading-snug text-zinc-100 sm:text-lg">
                      {tutorial.title}
                    </h2>
                    <p className="text-sm leading-relaxed text-zinc-300">
                      {tutorial.description}
                    </p>
                  </div>

                  {/* Vista previa del código inicial */}
                  <pre className="max-h-28 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs leading-5 text-zinc-200">
                    <code>{tutorial.starterCode}</code>
                  </pre>
                </div>

                {/* Pie de tarjeta: XP y acción */}
                <div className="flex items-center justify-between gap-3 border-t border-zinc-800/90 pt-3.5">
                  <span className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-violet-300">
                    <Sparkles className="h-4 w-4 text-violet-400" />
                    +{tutorial.xpReward} XP
                  </span>

                  <button
                    type="button"
                    onClick={() => handleOpenInStudio(tutorial.starterCode)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-cyan-400/10 px-3.5 py-2 text-xs font-semibold text-cyan-300 transition-all hover:border-cyan-400/70 hover:bg-cyan-400/20 hover:shadow-[0_0_14px_rgb(34_211_238_/_0.2)] sm:text-sm cursor-pointer"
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
    </section>
  );
}
