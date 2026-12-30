import {
  MOCK_USERS_BY_ROLE,
  mockProjects,
  mockTutorials,
} from '../data/mockData';
import type { Project, Tutorial, User, UserRole } from '../types';
import { ApiError, apiClient } from './apiClient';

const MOCK_DELAY_MS = 80;
const MOCK_ROLE_STORAGE_KEY = 'cv_mock_role';
const mockLikedProjectIds = new Set<string>();
let mockProjectStore: Project[] = mockProjects.map((project) => ({
  ...project,
}));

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

export interface CodeJam {
  id: string;
  title: string;
  description: string;
  theme?: string;
  status?: 'active' | 'upcoming' | 'finished';
  endsAt?: string;
  participantsCount?: number;
}

export interface RankingEntry {
  userId: string;
  username: string;
  xp?: number;
  level?: number;
  likesCount?: number;
  projectsCount?: number;
  rank?: number;
}

// ==========================================
// Auth / Usuario
// ==========================================

export async function getCurrentUser(): Promise<User> {
  if (isUsingMocks()) {
    return resolveMock(cloneUser(MOCK_USERS_BY_ROLE[activeMockRole]));
  }

  return apiClient.get<User>('/auth/me');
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
      mockProjectStore.filter((project) => project.authorId === current.id),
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
    return resolveMock([]);
  }

  return apiClient.get<CodeJam[]>('/code-jams');
}

export async function getCodeJamById(codeJamId: string): Promise<CodeJam> {
  if (isUsingMocks()) {
    throw new ApiError(404, `Code Jam "${codeJamId}" no encontrado.`);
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
    return resolveMock({ ok: true });
  }

  return apiClient.post(
    `/code-jams/${encodeURIComponent(codeJamId)}/submit`,
    payload,
  );
}

export async function getRanking(): Promise<RankingEntry[]> {
  if (isUsingMocks()) {
    return resolveMock([]);
  }

  return apiClient.get<RankingEntry[]>('/ranking');
}

export async function getCreatorsRanking(): Promise<RankingEntry[]> {
  if (isUsingMocks()) {
    return resolveMock([]);
  }

  return apiClient.get<RankingEntry[]>('/ranking/creators');
}

export const codevibeApi = {
  getCurrentUser,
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
};
