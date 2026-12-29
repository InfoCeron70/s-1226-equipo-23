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
      projects: {
        select: { _count: { select: { likes: true } } },
      },
    },
  });

  if (!user) throw new HttpError(404, "Usuario no encontrado.");

  const totalLikesReceived = user.projects.reduce((sum, p) => sum + p._count.likes, 0);

  return {
    id: user.id,
    email: user.email,
    username: user.username,
    role: toFrontendRole(user.role),
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    ...getLevelProgress(user.xp),
    projectsCount: user.projects.length,
    tutorialsCompleted: user.tutorialProgress.length,
    totalLikesReceived,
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

export async function getPublicUserProfile(usernameOrId: string) {
  const user = await prisma.user.findFirst({
    where: {
      OR: [{ id: usernameOrId }, { username: usernameOrId }],
    },
    include: {
      badges: {
        include: { badge: true },
        orderBy: { unlockedAt: "desc" },
      },
      tutorialProgress: {
        where: { status: "COMPLETED" },
        select: { id: true },
      },
      projects: {
        where: { isPublic: true },
        orderBy: { updatedAt: "desc" },
        include: { _count: { select: { likes: true, comments: true } } },
      },
    },
  });

  if (!user) throw new HttpError(404, "Usuario no encontrado.");

  const totalLikesReceived = user.projects.reduce((sum, p) => sum + p._count.likes, 0);

  return {
    id: user.id,
    username: user.username,
    role: toFrontendRole(user.role),
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    ...getLevelProgress(user.xp),
    stats: {
      publicProjectsCount: user.projects.length,
      tutorialsCompleted: user.tutorialProgress.length,
      totalLikesReceived,
      badgesUnlocked: user.badges.length,
    },
    badges: user.badges.map((ub) => ({
      slug: ub.badge.slug,
      name: ub.badge.name,
      description: ub.badge.description,
      icon: ub.badge.icon,
      unlockedAt: ub.unlockedAt,
    })),
    publicProjects: user.projects.map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      code: p.code,
      bpm: p.bpm,
      likesCount: p._count.likes,
      commentsCount: p._count.comments,
      updatedAt: p.updatedAt,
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
