import { Role } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { HttpError } from "../../utils/httpError";
import { toFrontendRole } from "../../utils/roleMapper";
import { awardXpAndEvaluateBadges } from "../gamification/gamification.service";

const authorSelect = {
  id: true,
  username: true,
  role: true,
  avatarUrl: true,
};

function formatProject(
  project: {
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
    _count?: { likes: number };
    likes?: Array<{ userId: string }>;
  }
) {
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
    likedByMe: project.likes ? project.likes.length > 0 : false,
    author: {
      ...project.author,
      role: toFrontendRole(project.author.role),
    },
  };
}

export async function listPublicProjects(viewerId?: string) {
  const projects = await prisma.project.findMany({
    where: { isPublic: true },
    orderBy: { updatedAt: "desc" },
    include: {
      author: { select: authorSelect },
      _count: { select: { likes: true } },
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
      _count: { select: { likes: true } },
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
      _count: { select: { likes: true } },
      ...(viewer?.id
        ? { likes: { where: { userId: viewer.id }, select: { userId: true } } }
        : {}),
    },
  });

  if (!project) {
    throw new HttpError(404, "Proyecto no encontrado.");
  }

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
    data: {
      ...input,
      authorId,
    },
    include: {
      author: { select: authorSelect },
      _count: { select: { likes: true } },
    },
  });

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
      _count: { select: { likes: true } },
      likes: { where: { userId: actor.id }, select: { userId: true } },
    },
  });

  return formatProject(updated);
}

export async function deleteProject(projectId: string, actor: { id: string; role: Role }) {
  const existing = await prisma.project.findUnique({ where: { id: projectId } });
  if (!existing) throw new HttpError(404, "Proyecto no encontrado.");

  if (existing.authorId !== actor.id && actor.role !== Role.ADMIN) {
    throw new HttpError(403, "Solo el autor o un administrador puede eliminar este proyecto.");
  }

  await prisma.project.delete({ where: { id: projectId } });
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
    liked = false;
  } else {
    await prisma.projectLike.create({ data: { userId, projectId } });
    liked = true;
  }

  const likesCount = await prisma.projectLike.count({ where: { projectId } });
  return { projectId, liked, likesCount };
}
