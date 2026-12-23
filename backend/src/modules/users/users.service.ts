import { prisma } from "../../config/prisma";
import { HttpError } from "../../utils/httpError";
import { fromFrontendRole, FrontendRole, toFrontendRole } from "../../utils/roleMapper";
import { getLevelProgress } from "../../utils/gamification";

export async function getUserProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      badges: {
        include: { badge: true },
        orderBy: { unlockedAt: "desc" },
      },
      tutorialProgress: {
        where: { status: "COMPLETED" },
        select: { tutorialId: true, completedAt: true },
      },
      _count: {
        select: { projects: true },
      },
    },
  });

  if (!user) throw new HttpError(404, "Usuario no encontrado.");

  return {
    id: user.id,
    email: user.email,
    username: user.username,
    role: toFrontendRole(user.role),
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    ...getLevelProgress(user.xp),
    projectsCount: user._count.projects,
    tutorialsCompleted: user.tutorialProgress.length,
    badges: user.badges.map((ub) => ({
      slug: ub.badge.slug,
      name: ub.badge.name,
      description: ub.badge.description,
      icon: ub.badge.icon,
      unlockedAt: ub.unlockedAt,
    })),
    createdAt: user.createdAt,
  };
}

export async function updateMyProfile(
  userId: string,
  data: { username?: string; bio?: string; avatarUrl?: string | null }
) {
  const user = await prisma.user.update({
    where: { id: userId },
    data,
    select: {
      id: true,
      email: true,
      username: true,
      role: true,
      avatarUrl: true,
      bio: true,
      xp: true,
      level: true,
    },
  });

  return {
    ...user,
    role: toFrontendRole(user.role),
  };
}

export async function listUsersForAdmin() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      email: true,
      username: true,
      role: true,
      xp: true,
      level: true,
      createdAt: true,
      _count: { select: { projects: true } },
    },
  });

  return users.map((u) => ({
    ...u,
    role: toFrontendRole(u.role),
    projectsCount: u._count.projects,
  }));
}

export async function updateUserRole(targetUserId: string, role: FrontendRole) {
  const updated = await prisma.user.update({
    where: { id: targetUserId },
    data: { role: fromFrontendRole(role) },
    select: {
      id: true,
      email: true,
      username: true,
      role: true,
    },
  });

  return {
    ...updated,
    role: toFrontendRole(updated.role),
  };
}
