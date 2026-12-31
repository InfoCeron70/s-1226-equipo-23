import {
  MOCK_USERS_BY_ROLE,
  mockAdminUser,
  mockCodeJams,
  mockCreatorsRanking,
  mockProjects,
  mockRanking,
  mockTutorials,
  mockUser,
} from '../data/mockData';
import type {
  CodeJam,
  Project,
  RankingEntry,
  Tutorial,
  User,
  UserRole,
} from '../types';
import {
  ApiError,
  apiClient,
  clearAuthToken,
  setAuthToken,
} from './apiClient';
import {
  evaluateCodeLocally,
  suggestCodeLocally,
} from './assistantFallback';

const MOCK_DELAY_MS = 80;
const MOCK_ROLE_STORAGE_KEY = 'cv_mock_role';
const mockLikedProjectIds = new Set<string>();
let mockProjectStore: Project[] = mockProjects.map((project) => ({
  ...project,
}));
let mockCodeJamStore: CodeJam[] = mockCodeJams.map((jam) => ({ ...jam }));

function readInitialMockRole(): UserRole {
  if (typeof window === 'undefined') return 'user';
  try {
    const stored = window.localStorage.getItem(MOCK_ROLE_STORAGE_KEY);
    if (stored === 'guest' || stored === 'user' || stored === 'admin') {
      return stored;
    }
  } catch {
    // Ignorar si localStorage no está disponible
  }
  return 'user';
}

let activeMockRole: UserRole = readInitialMockRole();

export function getMockCurrentUserRole(): UserRole {
  return activeMockRole;
}

export function setMockCurrentUserRole(role: UserRole): void {
  activeMockRole = role;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MOCK_ROLE_STORAGE_KEY, role);
  } catch {
    // Ignorar si localStorage no está disponible
  }
}

export function isUsingMocks(): boolean {
  const apiUrl = import.meta.env.VITE_API_URL?.trim();
  return import.meta.env.VITE_USE_MOCKS !== 'false' || !apiUrl;
}

function resolveMock<T>(data: T, delayMs = MOCK_DELAY_MS): Promise<T> {
  return new Promise((resolve) => {
    globalThis.setTimeout(() => resolve(data), delayMs);
  });
}

function cloneUser(user: User): User {
  return {
    ...user,
    badges: user.badges.map((badge) => ({ ...badge })),
  };
}

// ==========================================
// Tipos e Interfaces
// ==========================================

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

interface RawUserShape {
  id?: string;
  _id?: string;
  name?: string;
  username?: string;
  email?: string;
  avatarUrl?: string;
  avatar?: string;
  role?: string;
  level?: number;
  xp?: number;
  maxXp?: number;
  badges?: User['badges'];
}

interface RawAuthResponse {
  token?: string;
  accessToken?: string;
  access_token?: string;
  user?: RawUserShape;
  data?: {
    token?: string;
    accessToken?: string;
    user?: RawUserShape;
  };
}

function normalizeUser(raw: RawUserShape): User {
  const roleValue = raw.role;
  const role: UserRole =
    roleValue === 'admin' || roleValue === 'user' || roleValue === 'guest'
      ? roleValue
      : 'user';

  return {
    id: String(raw.id ?? raw._id ?? 'usr-api'),
    name: raw.name ?? raw.username ?? 'Creador',
    email: typeof raw.email === 'string' ? raw.email : undefined,
    avatarUrl: raw.avatarUrl ?? raw.avatar ?? '',
    role,
    level: typeof raw.level === 'number' ? raw.level : 1,
    xp: typeof raw.xp === 'number' ? raw.xp : 0,
    maxXp: typeof raw.maxXp === 'number' && raw.maxXp > 0 ? raw.maxXp : 1000,
    badges: Array.isArray(raw.badges) ? raw.badges : [],
  };
}

export interface CreateProjectPayload {
  title: string;
  code: string;
  bpm: number;
  authorId: string;
  authorName: string;
}

export interface UpdateProjectPayload {
  title: string;
  code: string;
  bpm: number;
}

export interface CommunityQueryParams {
  search?: string;
  sort?: 'popular' | 'recent';
  limit?: number;
  offset?: number;
}

export interface ProjectComment {
  id: string;
  projectId: string;
  authorId: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export type { CodeJam, RankingEntry };

export interface AssistantSuggestPayload {
  code: string;
  prompt: string;
  bpm?: number;
}

export interface AssistantSuggestResponse {
  explanation: string;
  suggestedCode?: string;
  recommendedBpm?: number;
  presetTitle?: string;
  source?: 'api' | 'mock';
}

export interface AssistantEvaluatePayload {
  code: string;
  bpm?: number;
}

export interface AssistantEvaluateResponse {
  score: number;
  summary: string;
  strengths: string[];
  suggestions: string[];
  source?: 'api' | 'mock';
}

interface RawAssistantSuggestResponse {
  explanation?: string;
  message?: string;
  reply?: string;
  suggestedCode?: string;
  code?: string;
  recommendedBpm?: number;
  bpm?: number;
  presetTitle?: string;
  title?: string;
}

interface RawAssistantEvaluateResponse {
  score?: number;
  rating?: number;
  summary?: string;
  feedback?: string;
  message?: string;
  strengths?: unknown;
  suggestions?: unknown;
  tips?: unknown;
}

// ==========================================
// Auth / Usuario
// ==========================================

export async function getCurrentUser(): Promise<User> {
  if (isUsingMocks()) {
    return resolveMock(cloneUser(MOCK_USERS_BY_ROLE[activeMockRole]));
  }

  const raw = await apiClient.get<RawUserShape | { user: RawUserShape }>(
    '/auth/me',
  );
  const rawUser =
    raw && typeof raw === 'object' && 'user' in raw && raw.user
      ? raw.user
      : (raw as RawUserShape);
  return normalizeUser(rawUser);
}

export async function login(payload: LoginPayload): Promise<AuthResponse> {
  if (isUsingMocks()) {
    const email = payload.email.trim().toLowerCase();
    if (!email || !payload.password) {
      throw new ApiError(400, 'Ingresa tu correo electrónico y contraseña.');
    }

    const baseUser = email.includes('admin') ? mockAdminUser : mockUser;
    setMockCurrentUserRole(baseUser.role);
    const token = `mock-jwt-${baseUser.role}`;
    setAuthToken(token);
    return resolveMock({
      token,
      user: {
        ...cloneUser(baseUser),
        email,
      },
    });
  }

  const raw = await apiClient.post<RawAuthResponse>('/auth/login', {
    email: payload.email.trim(),
    password: payload.password,
  });

  const token =
    raw.token ??
    raw.accessToken ??
    raw.access_token ??
    raw.data?.token ??
    raw.data?.accessToken;

  if (!token || typeof token !== 'string') {
    throw new ApiError(
      500,
      'El servidor no devolvió un token de autenticación válido.',
    );
  }

  setAuthToken(token);

  const rawUser = raw.user ?? raw.data?.user;
  const user = rawUser ? normalizeUser(rawUser) : await getCurrentUser();
  return { token, user };
}

export async function register(
  payload: RegisterPayload,
): Promise<AuthResponse> {
  if (isUsingMocks()) {
    const name = payload.name.trim();
    const email = payload.email.trim().toLowerCase();
    if (!name || !email || payload.password.length < 6) {
      throw new ApiError(
        400,
        'Completa nombre, correo válido y contraseña de al menos 6 caracteres.',
      );
    }

    const createdUser: User = {
      ...cloneUser(mockUser),
      name,
      email,
      role: 'user',
    };
    setMockCurrentUserRole('user');
    const token = 'mock-jwt-user';
    setAuthToken(token);
    return resolveMock({
      token,
      user: createdUser,
    });
  }

  const raw = await apiClient.post<RawAuthResponse>('/auth/register', {
    name: payload.name.trim(),
    email: payload.email.trim(),
    password: payload.password,
  });

  const token =
    raw.token ??
    raw.accessToken ??
    raw.access_token ??
    raw.data?.token ??
    raw.data?.accessToken;

  if (!token || typeof token !== 'string') {
    throw new ApiError(
      500,
      'El servidor no devolvió un token de autenticación válido.',
    );
  }

  setAuthToken(token);

  const rawUser = raw.user ?? raw.data?.user;
  const user = rawUser ? normalizeUser(rawUser) : await getCurrentUser();
  return { token, user };
}

export function logout(): void {
  clearAuthToken();
  if (isUsingMocks()) {
    setMockCurrentUserRole('guest');
  }
}

// ==========================================
// Tutoriales
// ==========================================

export async function getTutorials(): Promise<Tutorial[]> {
  if (isUsingMocks()) {
    return resolveMock(mockTutorials.map((tutorial) => ({ ...tutorial })));
  }

  return apiClient.get<Tutorial[]>('/tutorials');
}

// ==========================================
// Proyectos (Snippets / Tracks)
// ==========================================

export async function getProjects(): Promise<Project[]> {
  if (isUsingMocks()) {
    return resolveMock(
      mockProjectStore.map((project) => ({
        ...project,
        likes: project.likes + (mockLikedProjectIds.has(project.id) ? 1 : 0),
      })),
    );
  }

  return apiClient.get<Project[]>('/projects');
}

export async function getMyProjects(): Promise<Project[]> {
  if (isUsingMocks()) {
    const current = MOCK_USERS_BY_ROLE[activeMockRole];
    return resolveMock(
      mockProjectStore
        .filter((project) => project.authorId === current.id)
        .map((project) => ({
          ...project,
          likes: project.likes + (mockLikedProjectIds.has(project.id) ? 1 : 0),
        })),
    );
  }

  return apiClient.get<Project[]>('/projects/mine');
}

export async function getProjectById(projectId: string): Promise<Project> {
  if (isUsingMocks()) {
    const found = mockProjectStore.find((item) => item.id === projectId);
    if (!found) {
      throw new ApiError(404, `Proyecto "${projectId}" no encontrado.`);
    }
    return resolveMock({
      ...found,
      likes: found.likes + (mockLikedProjectIds.has(projectId) ? 1 : 0),
    });
  }

  return apiClient.get<Project>(`/projects/${encodeURIComponent(projectId)}`);
}

export async function createProject(
  payload: CreateProjectPayload,
): Promise<Project> {
  if (isUsingMocks()) {
    const newProject: Project = {
      id: `proj-${Date.now()}`,
      title: payload.title.trim(),
      authorId: payload.authorId,
      authorName: payload.authorName,
      code: payload.code,
      bpm: payload.bpm,
      likes: 0,
      createdAt: new Date().toISOString(),
    };
    mockProjectStore = [newProject, ...mockProjectStore];
    return resolveMock({ ...newProject });
  }

  return apiClient.post<Project>('/projects', payload);
}

export async function updateProject(
  projectId: string,
  payload: UpdateProjectPayload,
): Promise<Project> {
  if (isUsingMocks()) {
    const existing = mockProjectStore.find((item) => item.id === projectId);
    if (!existing) {
      throw new ApiError(404, `Proyecto "${projectId}" no encontrado.`);
    }

    const updated: Project = {
      ...existing,
      title: payload.title.trim(),
      code: payload.code,
      bpm: payload.bpm,
    };

    mockProjectStore = mockProjectStore.map((item) =>
      item.id === projectId ? updated : item,
    );

    return resolveMock({
      ...updated,
      likes: updated.likes + (mockLikedProjectIds.has(projectId) ? 1 : 0),
    });
  }

  return apiClient.put<Project>(
    `/projects/${encodeURIComponent(projectId)}`,
    payload,
  );
}

export async function deleteProject(projectId: string): Promise<void> {
  if (isUsingMocks()) {
    const exists = mockProjectStore.some((item) => item.id === projectId);
    if (!exists) {
      throw new ApiError(404, `Proyecto "${projectId}" no encontrado.`);
    }

    mockProjectStore = mockProjectStore.filter((item) => item.id !== projectId);
    mockLikedProjectIds.delete(projectId);
    return resolveMock(undefined);
  }

  return apiClient.delete<void>(`/projects/${encodeURIComponent(projectId)}`);
}

export async function toggleProjectLike(
  projectId: string,
): Promise<{ likes: number }> {
  if (isUsingMocks()) {
    const project = mockProjectStore.find((item) => item.id === projectId);
    if (!project) {
      throw new ApiError(404, `Proyecto "${projectId}" no encontrado.`);
    }

    if (mockLikedProjectIds.has(projectId)) {
      mockLikedProjectIds.delete(projectId);
    } else {
      mockLikedProjectIds.add(projectId);
    }

    const likes =
      project.likes + (mockLikedProjectIds.has(projectId) ? 1 : 0);
    return resolveMock({ likes });
  }

  return apiClient.post<{ likes: number }>(
    `/projects/${encodeURIComponent(projectId)}/like`,
  );
}

// ==========================================
// Comunidad / Social / Code Jams / Ranking
// ==========================================

export async function getCommunityProjects(
  params: CommunityQueryParams = {},
): Promise<Project[]> {
  if (isUsingMocks()) {
    let items = mockProjectStore.map((project) => ({
      ...project,
      likes: project.likes + (mockLikedProjectIds.has(project.id) ? 1 : 0),
    }));

    if (params.search?.trim()) {
      const q = params.search.trim().toLowerCase();
      items = items.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.authorName.toLowerCase().includes(q),
      );
    }

    if (params.sort === 'popular') {
      items.sort((a, b) => b.likes - a.likes);
    } else {
      items.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    }

    const offset = params.offset ?? 0;
    const limit = params.limit ?? items.length;
    return resolveMock(items.slice(offset, offset + limit));
  }

  const query = new URLSearchParams();
  if (params.search) query.set('search', params.search);
  if (params.sort) query.set('sort', params.sort);
  if (typeof params.limit === 'number') query.set('limit', String(params.limit));
  if (typeof params.offset === 'number') {
    query.set('offset', String(params.offset));
  }

  const qs = query.toString();
  return apiClient.get<Project[]>(`/community${qs ? `?${qs}` : ''}`);
}

export async function getProjectComments(
  projectId: string,
): Promise<ProjectComment[]> {
  if (isUsingMocks()) {
    return resolveMock([]);
  }

  return apiClient.get<ProjectComment[]>(
    `/projects/${encodeURIComponent(projectId)}/comments`,
  );
}

export async function createProjectComment(
  projectId: string,
  content: string,
): Promise<ProjectComment> {
  if (isUsingMocks()) {
    const user = MOCK_USERS_BY_ROLE[activeMockRole];
    return resolveMock({
      id: `comment-${Date.now()}`,
      projectId,
      authorId: user.id,
      authorName: user.name,
      content: content.trim(),
      createdAt: new Date().toISOString(),
    });
  }

  return apiClient.post<ProjectComment>(
    `/projects/${encodeURIComponent(projectId)}/comments`,
    { content },
  );
}

export async function deleteProjectComment(commentId: string): Promise<void> {
  if (isUsingMocks()) {
    return resolveMock(undefined);
  }

  return apiClient.delete<void>(
    `/projects/comments/${encodeURIComponent(commentId)}`,
  );
}

export async function getCodeJams(): Promise<CodeJam[]> {
  if (isUsingMocks()) {
    return resolveMock(mockCodeJamStore.map((jam) => ({ ...jam })));
  }

  return apiClient.get<CodeJam[]>('/code-jams');
}

export async function getCodeJamById(codeJamId: string): Promise<CodeJam> {
  if (isUsingMocks()) {
    const found = mockCodeJamStore.find((item) => item.id === codeJamId);
    if (!found) {
      throw new ApiError(404, `Code Jam "${codeJamId}" no encontrado.`);
    }
    return resolveMock({ ...found });
  }

  return apiClient.get<CodeJam>(
    `/code-jams/${encodeURIComponent(codeJamId)}`,
  );
}

export async function submitToCodeJam(
  codeJamId: string,
  payload: { projectId: string },
): Promise<unknown> {
  if (isUsingMocks()) {
    const target = mockCodeJamStore.find((item) => item.id === codeJamId);
    if (!target) {
      throw new ApiError(404, `Code Jam "${codeJamId}" no encontrado.`);
    }
    mockCodeJamStore = mockCodeJamStore.map((item) =>
      item.id === codeJamId
        ? {
            ...item,
            participantsCount: (item.participantsCount ?? 0) + 1,
          }
        : item,
    );
    return resolveMock({ ok: true, codeJamId, projectId: payload.projectId });
  }

  return apiClient.post(
    `/code-jams/${encodeURIComponent(codeJamId)}/submit`,
    payload,
  );
}

export async function getRanking(): Promise<RankingEntry[]> {
  if (isUsingMocks()) {
    return resolveMock(mockRanking.map((entry) => ({ ...entry })));
  }

  return apiClient.get<RankingEntry[]>('/ranking');
}

export async function getCreatorsRanking(): Promise<RankingEntry[]> {
  if (isUsingMocks()) {
    const totalsByAuthor = new Map<
      string,
      { username: string; likesCount: number; projectsCount: number }
    >();

    for (const project of mockProjectStore) {
      const currentLikes =
        project.likes + (mockLikedProjectIds.has(project.id) ? 1 : 0);
      const existing = totalsByAuthor.get(project.authorId);
      if (existing) {
        existing.likesCount += currentLikes;
        existing.projectsCount += 1;
      } else {
        totalsByAuthor.set(project.authorId, {
          username: project.authorName,
          likesCount: currentLikes,
          projectsCount: 1,
        });
      }
    }

    if (totalsByAuthor.size === 0) {
      return resolveMock(mockCreatorsRanking.map((entry) => ({ ...entry })));
    }

    const ranked: RankingEntry[] = Array.from(totalsByAuthor.entries())
      .map(([userId, stats]) => ({
        userId,
        username: stats.username,
        likesCount: stats.likesCount,
        projectsCount: stats.projectsCount,
      }))
      .sort((a, b) => (b.likesCount ?? 0) - (a.likesCount ?? 0))
      .map((entry, idx) => ({ ...entry, rank: idx + 1 }));

    return resolveMock(ranked);
  }

  return apiClient.get<RankingEntry[]>('/ranking/creators');
}

// ==========================================
// Asistente IA
// ==========================================

export async function suggestCode(
  payload: AssistantSuggestPayload,
): Promise<AssistantSuggestResponse> {
  if (isUsingMocks()) {
    const localReply = suggestCodeLocally(
      payload.prompt,
      payload.code,
      payload.bpm ?? 120,
    );
    return resolveMock({
      ...localReply,
      source: 'mock',
    });
  }

  const raw = await apiClient.post<RawAssistantSuggestResponse>(
    '/assistant/suggest',
    payload,
  );

  const explanation =
    raw.explanation ??
    raw.message ??
    raw.reply ??
    'Sugerencia generada por el asistente IA.';
  const suggestedCode = raw.suggestedCode ?? raw.code;
  const rawBpm = raw.recommendedBpm ?? raw.bpm;

  return {
    explanation,
    suggestedCode:
      typeof suggestedCode === 'string' && suggestedCode.trim().length > 0
        ? suggestedCode
        : undefined,
    recommendedBpm:
      typeof rawBpm === 'number' && Number.isFinite(rawBpm) ? rawBpm : undefined,
    presetTitle: raw.presetTitle ?? raw.title,
    source: 'api',
  };
}

export async function evaluateCode(
  payload: AssistantEvaluatePayload,
): Promise<AssistantEvaluateResponse> {
  if (isUsingMocks()) {
    const localEvaluation = evaluateCodeLocally(
      payload.code,
      payload.bpm ?? 120,
    );
    return resolveMock({
      ...localEvaluation,
      source: 'mock',
    });
  }

  const raw = await apiClient.post<RawAssistantEvaluateResponse>(
    '/assistant/evaluate',
    payload,
  );

  const numericScore =
    typeof raw.score === 'number'
      ? raw.score
      : typeof raw.rating === 'number'
        ? raw.rating
        : 75;

  const strengths = Array.isArray(raw.strengths)
    ? raw.strengths.filter((item): item is string => typeof item === 'string')
    : [];

  const rawSuggestions = Array.isArray(raw.suggestions)
    ? raw.suggestions
    : Array.isArray(raw.tips)
      ? raw.tips
      : [];
  const suggestions = rawSuggestions.filter(
    (item): item is string => typeof item === 'string',
  );

  return {
    score: Math.min(100, Math.max(0, Math.round(numericScore))),
    summary:
      raw.summary ??
      raw.feedback ??
      raw.message ??
      'Evaluación completada por el asistente IA.',
    strengths,
    suggestions,
    source: 'api',
  };
}

export const codevibeApi = {
  getCurrentUser,
  login,
  register,
  logout,
  getTutorials,
  getProjects,
  getMyProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  toggleProjectLike,
  getCommunityProjects,
  getProjectComments,
  createProjectComment,
  deleteProjectComment,
  getCodeJams,
  getCodeJamById,
  submitToCodeJam,
  getRanking,
  getCreatorsRanking,
  suggestCode,
  evaluateCode,
};
