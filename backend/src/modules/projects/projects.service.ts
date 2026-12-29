import { Role } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { HttpError } from "../../utils/httpError";
import { toFrontendRole } from "../../utils/roleMapper";
import { hasInappropriateLanguage } from "../../utils/moderation";
import { invalidateCache } from "../../utils/cache";
import { awardXpAndEvaluateBadges } from "../gamification/gamification.service";

const authorSelect = {
  id: true,
  username: true,
  role: true,
  avatarUrl: true,
};

function formatProject(project: {
  id: string;
  title: string;
  description: string | null;
  code: string;
  bpm: number;
  isPublic: boolean;
  authorId: string;
  createdAt: Date;
  updatedAt: Date;
  author: {
    id: string;
    username: string;
    role: Role;
    avatarUrl: string | null;
  };
  _count?: { likes: number; comments?: number };
  likes?: Array<{ userId: string }>;
}) {
  return {
    id: project.id,
    title: project.title,
    description: project.description,
    code: project.code,
    bpm: project.bpm,
    isPublic: project.isPublic,
    authorId: project.authorId,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
    likesCount: project._count?.likes ?? 0,
    commentsCount: project._count?.comments ?? 0,
    likedByMe: project.likes ? project.likes.length > 0 : false,
    author: {
      ...project.author,
      role: toFrontendRole(project.author.role),
    },
  };
}

export async function listPublicProjects(
  viewerId?: string,
  filters?: { search?: string; authorId?: string; sort?: string; limit?: number; offset?: number }
) {
  const orderBy =
    filters?.sort === "popular"
      ? [{ likes: { _count: "desc" as const } }, { updatedAt: "desc" as const }]
      : [{ updatedAt: "desc" as const }];

  const projects = await prisma.project.findMany({
    where: {
      isPublic: true,
      ...(filters?.authorId ? { authorId: filters.authorId } : {}),
      ...(filters?.search
        ? {
            OR: [
              { title: { contains: filters.search, mode: "insensitive" } },
              { description: { contains: filters.search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy,
    take: filters?.limit ? Math.min(filters.limit, 100) : 50,
    skip: filters?.offset ?? 0,
    include: {
      author: { select: authorSelect },
      _count: { select: { likes: true, comments: true } },
      ...(viewerId
        ? { likes: { where: { userId: viewerId }, select: { userId: true } } }
        : {}),
    },
  });

  return projects.map(formatProject);
}

export async function listMyProjects(authorId: string) {
  const projects = await prisma.project.findMany({
    where: { authorId },
    orderBy: { updatedAt: "desc" },
    include: {
      author: { select: authorSelect },
      _count: { select: { likes: true, comments: true } },
      likes: { where: { userId: authorId }, select: { userId: true } },
    },
  });
  return projects.map(formatProject);
}

export async function getProjectById(projectId: string, viewer?: { id: string; role: Role }) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      author: { select: authorSelect },
      _count: { select: { likes: true, comments: true } },
      ...(viewer?.id
        ? { likes: { where: { userId: viewer.id }, select: { userId: true } } }
        : {}),
    },
  });

  if (!project) throw new HttpError(404, "Proyecto no encontrado.");

  const isOwner = viewer?.id === project.authorId;
  const isAdmin = viewer?.role === Role.ADMIN;

  if (!project.isPublic && !isOwner && !isAdmin) {
    throw new HttpError(403, "Este proyecto es privado.");
  }

  return formatProject(project);
}

export async function createProject(
  authorId: string,
  input: { title: string; description?: string; code: string; bpm: number; isPublic: boolean }
) {
  const project = await prisma.project.create({
    data: { ...input, authorId },
    include: {
      author: { select: authorSelect },
      _count: { select: { likes: true, comments: true } },
    },
  });

  invalidateCache("ranking:");
  const gamification = await awardXpAndEvaluateBadges(authorId, 15);

  return {
    project: formatProject(project),
    gamification,
  };
}

export async function updateProject(
  projectId: string,
  actor: { id: string; role: Role },
  input: Partial<{ title: string; description?: string; code: string; bpm: number; isPublic: boolean }>
) {
  const existing = await prisma.project.findUnique({ where: { id: projectId } });
  if (!existing) throw new HttpError(404, "Proyecto no encontrado.");

  if (existing.authorId !== actor.id && actor.role !== Role.ADMIN) {
    throw new HttpError(403, "Solo el autor o un administrador puede modificar este proyecto.");
  }

  const updated = await prisma.project.update({
    where: { id: projectId },
    data: input,
    include: {
      author: { select: authorSelect },
      _count: { select: { likes: true, comments: true } },
      likes: { where: { userId: actor.id }, select: { userId: true } },
    },
  });

  invalidateCache("ranking:");
  return formatProject(updated);
}

export async function deleteProject(projectId: string, actor: { id: string; role: Role }) {
  const existing = await prisma.project.findUnique({ where: { id: projectId } });
  if (!existing) throw new HttpError(404, "Proyecto no encontrado.");

  if (existing.authorId !== actor.id && actor.role !== Role.ADMIN) {
    throw new HttpError(403, "Solo el autor o un administrador puede eliminar este proyecto.");
  }

  await prisma.project.delete({ where: { id: projectId } });
  invalidateCache("ranking:");
  return { deleted: true, id: projectId };
}

export async function toggleProjectLike(projectId: string, userId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true, isPublic: true, authorId: true },
  });
  if (!project) throw new HttpError(404, "Proyecto no encontrado.");
  if (!project.isPublic && project.authorId !== userId) {
    throw new HttpError(403, "No puedes reaccionar a un proyecto privado.");
  }

  const existing = await prisma.projectLike.findUnique({
    where: { userId_projectId: { userId, projectId } },
  });

  let liked = false;
  if (existing) {
    await prisma.projectLike.delete({ where: { id: existing.id } });
  } else {
    await prisma.projectLike.create({ data: { userId, projectId } });
    liked = true;
  }

  invalidateCache("ranking:");
  const likesCount = await prisma.projectLike.count({ where: { projectId } });
  return { projectId, liked, likesCount };
}

export async function listProjectComments(projectId: string, viewer?: { id: string; role: Role }) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true, isPublic: true, authorId: true },
  });
  if (!project) throw new HttpError(404, "Proyecto no encontrado.");
  if (!project.isPublic && viewer?.id !== project.authorId && viewer?.role !== Role.ADMIN) {
    throw new HttpError(403, "Este proyecto es privado.");
  }

  const comments = await prisma.comment.findMany({
    where: { projectId },
    orderBy: { createdAt: "desc" },
    include: { author: { select: authorSelect } },
  });

  return comments.map((c) => ({
    id: c.id,
    content: c.content,
    projectId: c.projectId,
    authorId: c.authorId,
    createdAt: c.createdAt,
    author: {
      ...c.author,
      role: toFrontendRole(c.author.role),
    },
  }));
}

export async function createProjectComment(projectId: string, authorId: string, content: string) {
  if (hasInappropriateLanguage(content)) {
    throw new HttpError(400, "Tu comentario contiene lenguaje inapropiado. Mantén un tono respetuoso.");
  }

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true, isPublic: true, authorId: true },
  });
  if (!project) throw new HttpError(404, "Proyecto no encontrado.");
  if (!project.isPublic && project.authorId !== authorId) {
    throw new HttpError(403, "No puedes comentar en un proyecto privado.");
  }

  const comment = await prisma.comment.create({
    data: { projectId, authorId, content },
    include: { author: { select: authorSelect } },
  });

  return {
    id: comment.id,
    content: comment.content,
    projectId: comment.projectId,
    authorId: comment.authorId,
    createdAt: comment.createdAt,
    author: {
      ...comment.author,
      role: toFrontendRole(comment.author.role),
    },
  };
}

export async function deleteProjectComment(commentId: string, actor: { id: string; role: Role }) {
  const existing = await prisma.comment.findUnique({ where: { id: commentId } });
  if (!existing) throw new HttpError(404, "Comentario no encontrado.");

  if (existing.authorId !== actor.id && actor.role !== Role.ADMIN) {
    throw new HttpError(403, "Solo el autor del comentario o un administrador puede eliminarlo.");
  }

  await prisma.comment.delete({ where: { id: commentId } });
  return { deleted: true, id: commentId };
}
