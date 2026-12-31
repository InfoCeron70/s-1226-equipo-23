import type {
  Badge,
  CodeJam,
  Project,
  RankingEntry,
  Tutorial,
  User,
  UserRole,
} from '../types';

export const mockBadges: Badge[] = [
  {
    id: 'badge-first-beat',
    title: 'Primer Beat',
    description: 'Ejecutaste tu primer patrón rítmico en el estudio.',
    icon: 'Disc3',
    unlockedAt: '2026-11-12T18:30:00Z',
  },
  {
    id: 'badge-synth-architect',
    title: 'Arquitecto Synth',
    description: 'Creaste una línea de bajo modulada con filtro resonante.',
    icon: 'AudioWaveform',
    unlockedAt: '2026-11-28T21:15:00Z',
  },
  {
    id: 'badge-live-performer',
    title: 'Live Performer',
    description: 'Publica un proyecto en la comunidad y recibe 25 likes.',
    icon: 'Sparkles',
  },
];

export const mockGuestUser: User = {
  id: 'guest',
  name: 'Invitado',
  avatarUrl: '',
  role: 'guest',
  level: 0,
  xp: 0,
  maxXp: 100,
  badges: [],
};

export const mockUser: User = {
  id: 'usr-01',
  name: 'Alex Nova',
  email: 'alex.nova@codevibe.dev',
  avatarUrl: 'https://api.dicebear.com/9.x/bottts-neutral/svg?seed=AlexNova',
  role: 'user',
  level: 4,
  xp: 640,
  maxXp: 1000,
  badges: mockBadges.filter((badge) => Boolean(badge.unlockedAt)),
};

export const mockAdminUser: User = {
  id: 'usr-admin',
  name: 'Sofía Vega',
  email: 'sofia.vega@codevibe.dev',
  avatarUrl: 'https://api.dicebear.com/9.x/bottts-neutral/svg?seed=SofiaAdmin',
  role: 'admin',
  level: 10,
  xp: 920,
  maxXp: 1000,
  badges: mockBadges.map((badge) => ({
    ...badge,
    unlockedAt: badge.unlockedAt ?? '2026-12-10T12:00:00Z',
  })),
};

export const MOCK_USERS_BY_ROLE: Record<UserRole, User> = {
  guest: mockGuestUser,
  user: mockUser,
  admin: mockAdminUser,
};

export const mockTutorials: Tutorial[] = [
  {
    id: 'tut-01',
    title: 'Ritmo House 4/4 con Percusión Básica',
    difficulty: 'beginner',
    xpReward: 100,
    completed: true,
    description:
      'Aprende a construir un pulso sólido de bombo, caja y hi-hat usando secuencias rítmicas cíclicas.',
    starterCode: `// Tutorial 1: Groove House 4/4
stack(
  sound("bd*4"),
  sound("~ cp ~ cp"),
  sound("hh*8").gain(0.45)
)`,
  },
  {
    id: 'tut-02',
    title: 'Línea de Bajo Acid con Filtro Modulado',
    difficulty: 'intermediate',
    xpReward: 200,
    completed: false,
    description:
      'Combina notas en escala menor con un sintetizador sawtooth y modulación LFO en el cutoff.',
    starterCode: `// Tutorial 2: Acid Bassline
note("c2 c2 eb2 g2 bb1 c2 g1 bb1")
  .sound("sawtooth")
  .lpf(sine.range(320, 1800).slow(4))
  .resonance(12)`,
  },
  {
    id: 'tut-03',
    title: 'Arpegios Polirrítmicos y Delay Espacial',
    difficulty: 'advanced',
    xpReward: 350,
    completed: false,
    description:
      'Superpone subdivisiones euclidianas con paneo estéreo y eco sincronizado al tempo.',
    starterCode: `// Tutorial 3: Euclidian Arpeggio
note("c4 eb4 g4 bb4 d5")
  .euclid(5, 8)
  .sound("triangle")
  .delay(0.35)
  .room(0.6)`,
  },
];

export const mockProjects: Project[] = [
  {
    id: 'proj-01',
    title: 'Midnight Neon Pulse',
    authorId: 'usr-luna',
    authorName: 'LunaSynth',
    code: `stack(
  sound("bd*4, ~ sd ~ sd, hh*16").gain(0.6),
  note("a1 a1 c2 e2").sound("sawtooth").lpf(900)
)`,
    bpm: 124,
    likes: 42,
    createdAt: '2026-12-01T20:10:00Z',
  },
  {
    id: 'proj-02',
    title: 'Cybernetic Rain Lo-Fi',
    authorId: 'usr-01',
    authorName: 'Alex Nova',
    code: `stack(
  sound("bd ~ [~ bd] ~, ~ sd ~ ~").slow(1.1),
  note("<[c4,eb4,g4,bb4] [f3,ab3,c4,eb4]>").sound("sine").room(0.75)
)`,
    bpm: 88,
    likes: 31,
    createdAt: '2026-12-06T14:45:00Z',
  },
  {
    id: 'proj-03',
    title: 'Emerald Acid Loop',
    authorId: 'usr-valeria',
    authorName: 'ValeriaCode',
    code: `stack(
  sound("bd*4, [~ hh]*4, ~ cp ~ cp"),
  note("e2 e2 g2 b2 d3 e2 b1 d2").sound("square").lpf(1400).resonance(14)
)`,
    bpm: 134,
    likes: 57,
    createdAt: '2026-12-11T23:05:00Z',
  },
];

export const mockCodeJams: CodeJam[] = [
  {
    id: 'jam-01',
    title: 'Neon Synthwave Challenge',
    description:
      'Compón un patrón retro-futurista entre 115 y 130 BPM combinando bajos sawtooth con percusión electrónica.',
    theme: 'Synthwave & 80s',
    status: 'active',
    endsAt: '2027-01-15T23:59:00Z',
    participantsCount: 18,
  },
  {
    id: 'jam-02',
    title: 'Midnight Lo-Fi Session',
    description:
      'Crea un beat relajado por debajo de 95 BPM usando acordes suaves en onda sine o triangle.',
    theme: 'Lo-Fi Chill',
    status: 'active',
    endsAt: '2027-01-22T23:59:00Z',
    participantsCount: 11,
  },
  {
    id: 'jam-03',
    title: 'Acid Bassline Sprint',
    description:
      'Edición anterior enfocada en líneas de bajo ácidas y patrones rítmicos de pista.',
    theme: 'Acid & Polyrhythm',
    status: 'finished',
    endsAt: '2026-12-20T23:59:00Z',
    participantsCount: 24,
  },
];

export const mockRanking: RankingEntry[] = [
  {
    userId: mockAdminUser.id,
    username: mockAdminUser.name,
    xp: 1920,
    level: mockAdminUser.level,
    rank: 1,
  },
  {
    userId: 'usr-valeria',
    username: 'ValeriaCode',
    xp: 1480,
    level: 7,
    rank: 2,
  },
  {
    userId: 'usr-luna',
    username: 'LunaSynth',
    xp: 1190,
    level: 6,
    rank: 3,
  },
  {
    userId: mockUser.id,
    username: mockUser.name,
    xp: mockUser.xp,
    level: mockUser.level,
    rank: 4,
  },
];

export const mockCreatorsRanking: RankingEntry[] = [...mockProjects]
  .sort((a, b) => b.likes - a.likes)
  .map((project, index) => ({
    userId: project.authorId,
    username: project.authorName,
    likesCount: project.likes,
    projectsCount: 1,
    rank: index + 1,
  }));
