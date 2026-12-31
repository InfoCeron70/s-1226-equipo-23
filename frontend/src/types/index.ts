/** Roles de acceso disponibles en CodeVibe. */
export type UserRole = 'guest' | 'user' | 'admin';

/** Dificultades disponibles para los tutoriales interactivos. */
export type TutorialDifficulty = 'beginner' | 'intermediate' | 'advanced';

/** Medalla o logro desbloqueable dentro de CodeVibe. */
export interface Badge {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt?: string;
}

/** Perfil de usuario y progreso de gamificación. */
export interface User {
  id: string;
  name: string;
  email?: string;
  avatarUrl: string;
  role: UserRole;
  level: number;
  xp: number;
  maxXp: number;
  badges: Badge[];
}

/** Tutorial interactivo de live coding musical. */
export interface Tutorial {
  id: string;
  title: string;
  difficulty: TutorialDifficulty;
  xpReward: number;
  completed: boolean;
  description: string;
  starterCode: string;
}

/** Proyecto musical creado y compartido por la comunidad. */
export interface Project {
  id: string;
  title: string;
  authorId: string;
  authorName: string;
  code: string;
  bpm: number;
  likes: number;
  createdAt: string;
}

/** Reto o evento comunitario Code Jam. */
export interface CodeJam {
  id: string;
  title: string;
  description: string;
  theme?: string;
  status?: 'active' | 'upcoming' | 'finished';
  endsAt?: string;
  participantsCount?: number;
}

/** Entrada del ranking general o de creadores. */
export interface RankingEntry {
  userId: string;
  username: string;
  xp?: number;
  level?: number;
  likesCount?: number;
  projectsCount?: number;
  rank?: number;
}

/** Preset educativo sugerido por el Asistente IA del Estudio. */
export interface AssistantPresetItem {
  id: string;
  title: string;
  description: string;
  bpm: number;
  code: string;
  tag: string;
}
