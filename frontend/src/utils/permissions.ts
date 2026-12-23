import type { Project, User, UserRole } from '../types';

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Admin',
  user: 'Creador',
  guest: 'Invitado',
};

export function isAuthenticated(user: User | null | undefined): user is User {
  return Boolean(user && user.role !== 'guest');
}

export function isAdmin(user: User | null | undefined): boolean {
  return user?.role === 'admin';
}

export function canEditProject(
  user: User | null | undefined,
  project: Pick<Project, 'authorId'>,
): boolean {
  if (!isAuthenticated(user)) return false;
  return isAdmin(user) || user.id === project.authorId;
}

export function canDeleteProject(
  user: User | null | undefined,
  project: Pick<Project, 'authorId'>,
): boolean {
  if (!isAuthenticated(user)) return false;
  return isAdmin(user) || user.id === project.authorId;
}

export function canManageTutorials(user: User | null | undefined): boolean {
  return isAdmin(user);
}

export function canSaveOrLike(user: User | null | undefined): boolean {
  return isAuthenticated(user);
}

export function hasAllowedRole(
  user: User | null | undefined,
  allowedRoles?: UserRole[],
): boolean {
  if (!user) return false;
  if (!allowedRoles || allowedRoles.length === 0) return true;
  return allowedRoles.includes(user.role);
}
