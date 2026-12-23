import {
  AudioWaveform,
  Award,
  CheckCircle2,
  Disc3,
  Lock,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  ErrorState,
  LoadingState,
  RoleBadge,
  UserAvatar,
} from '../../components/ui';
import { mockBadges } from '../../data/mockData';
import { useAsyncData } from '../../hooks/useAsyncData';
import { codevibeApi } from '../../services';
import { useAppStore } from '../../store/useAppStore';
import { formatDisplayDate } from '../../utils/formatDate';

const BADGE_ICON_MAP: Record<string, LucideIcon> = {
  Disc3,
  AudioWaveform,
  Sparkles,
};

export function ProfileView() {
  const currentUserRole = useAppStore((state) => state.currentUser.role);

  const { data: user, isLoading, error, retry } = useAsyncData(
    codevibeApi.getCurrentUser,
    currentUserRole,
  );

  const xpPercentage = user
    ? Math.min(100, Math.max(0, Math.round((user.xp / user.maxXp) * 100)))
    : 0;
  const xpRemaining = user ? Math.max(0, user.maxXp - user.xp) : 0;

  const unlockedById = new Map(
    (user?.badges ?? []).map((badge) => [badge.id, badge]),
  );

  return (
    <section className="space-y-6">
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
              Progreso de creador, nivel y vitrina de medallas
            </p>
          </div>
        </div>

        {user && <RoleBadge role={user.role} />}
      </header>

      {isLoading ? (
        <LoadingState message="Cargando perfil del creador..." />
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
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
