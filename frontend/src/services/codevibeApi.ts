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

export async function getCurrentUser(): Promise<User> {
  if (isUsingMocks()) {
    return resolveMock(cloneUser(MOCK_USERS_BY_ROLE[activeMockRole]));
  }

  return apiClient.get<User>('/users/me');
}

export async function getTutorials(): Promise<Tutorial[]> {
  if (isUsingMocks()) {
    return resolveMock(mockTutorials.map((tutorial) => ({ ...tutorial })));
  }

  return apiClient.get<Tutorial[]>('/tutorials');
}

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

export const codevibeApi = {
  getCurrentUser,
  getTutorials,
  getProjects,
  createProject,
  updateProject,
  deleteProject,
  toggleProjectLike,
};
