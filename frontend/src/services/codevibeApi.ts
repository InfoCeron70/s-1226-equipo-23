import { mockProjects, mockTutorials, mockUser } from '../data/mockData';
import type { Project, Tutorial, User } from '../types';
import { ApiError, apiClient } from './apiClient';

const MOCK_DELAY_MS = 80;
const mockLikedProjectIds = new Set<string>();

export function isUsingMocks(): boolean {
  const apiUrl = import.meta.env.VITE_API_URL?.trim();
  return import.meta.env.VITE_USE_MOCKS !== 'false' || !apiUrl;
}

function resolveMock<T>(data: T, delayMs = MOCK_DELAY_MS): Promise<T> {
  return new Promise((resolve) => {
    globalThis.setTimeout(() => resolve(data), delayMs);
  });
}

export async function getCurrentUser(): Promise<User> {
  if (isUsingMocks()) {
    return resolveMock({
      ...mockUser,
      badges: mockUser.badges.map((badge) => ({ ...badge })),
    });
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
      mockProjects.map((project) => ({
        ...project,
        likes: project.likes + (mockLikedProjectIds.has(project.id) ? 1 : 0),
      })),
    );
  }

  return apiClient.get<Project[]>('/projects');
}

export async function toggleProjectLike(
  projectId: string,
): Promise<{ likes: number }> {
  if (isUsingMocks()) {
    const project = mockProjects.find((item) => item.id === projectId);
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
  toggleProjectLike,
};
