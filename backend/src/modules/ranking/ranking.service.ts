import { prisma } from "../../config/prisma";
import { getCached, setCached } from "../../utils/cache";
import { toFrontendRole } from "../../utils/roleMapper";
import { getLevelProgress } from "../../utils/gamification";

export async function getProjectsRanking(limit = 20) {
  const safeLimit = Math.min(Math.max(limit, 1), 100);
  const cacheKey = `ranking:projects:${safeLimit}`;
  const cached = getCached<unknown[]>(cacheKey);
  if (cached) return cached;

  const projects = await prisma.project.findMany({
    where: { isPublic: true },
    take: safeLimit,
    orderBy: [{ likes: { _count: "desc" } }, { comments: { _count: "desc" } }, { updatedAt: "desc" }],
    include: {
      author: { select: { id: true, username: true, role: true, avatarUrl: true } },
      _count: { select: { likes: true, comments: true } },
    },
  });

  const ranked = projects.map((p, index) => ({
    rank: index + 1,
    id: p.id,
    title: p.title,
    description: p.description,
    code: p.code,
    bpm: p.bpm,
    likesCount: p._count.likes,
    commentsCount: p._count.comments,
    score: p._count.likes * 3 + p._count.comments,
    author: { ...p.author, role: toFrontendRole(p.author.role) },
    updatedAt: p.updatedAt,
  }));

  setCached(cacheKey, ranked, 30_000);
  return ranked;
}

export async function getCreatorsRanking(limit = 20) {
  const safeLimit = Math.min(Math.max(limit, 1), 100);
  const cacheKey = `ranking:creators:${safeLimit}`;
  const cached = getCached<unknown[]>(cacheKey);
  if (cached) return cached;

  const users = await prisma.user.findMany({
    take: safeLimit,
    orderBy: [{ xp: "desc" }, { createdAt: "asc" }],
    select: {
      id: true,
      username: true,
      role: true,
      avatarUrl: true,
      xp: true,
      _count: { select: { projects: true, badges: true } },
    },
  });

  const ranked = users.map((u, index) => ({
    rank: index + 1,
    id: u.id,
    username: u.username,
    role: toFrontendRole(u.role),
    avatarUrl: u.avatarUrl,
    ...getLevelProgress(u.xp),
    projectsCount: u._count.projects,
    badgesCount: u._count.badges,
  }));

  setCached(cacheKey, ranked, 30_000);
  return ranked;
}
