import { prisma } from "../../config/prisma";
import { HttpError } from "../../utils/httpError";
import { toFrontendRole } from "../../utils/roleMapper";
import { awardXpAndEvaluateBadges } from "../gamification/gamification.service";

export async function listCodeJams() {
  const jams = await prisma.codeJam.findMany({
    orderBy: [{ isActive: "desc" }, { endsAt: "desc" }],
    include: {
      _count: { select: { submissions: true } },
    },
  });

  return jams.map((j) => ({
    ...j,
    submissionsCount: j._count.submissions,
  }));
}

export async function getCodeJamByIdOrSlug(idOrSlug: string) {
  const jam = await prisma.codeJam.findFirst({
    where: {
      OR: [{ id: idOrSlug }, { slug: idOrSlug }],
    },
    include: {
      submissions: {
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { id: true, username: true, role: true, avatarUrl: true } },
          project: {
            select: {
              id: true,
              title: true,
              code: true,
              bpm: true,
              _count: { select: { likes: true, comments: true } },
            },
          },
        },
      },
    },
  });

  if (!jam) throw new HttpError(404, "Code Jam no encontrado.");

  return {
    ...jam,
    submissions: jam.submissions.map((s) => ({
      id: s.id,
      note: s.note,
      createdAt: s.createdAt,
      user: { ...s.user, role: toFrontendRole(s.user.role) },
      project: {
        id: s.project.id,
        title: s.project.title,
        code: s.project.code,
        bpm: s.project.bpm,
        likesCount: s.project._count.likes,
        commentsCount: s.project._count.comments,
      },
    })),
  };
}

export async function createCodeJam(input: {
  slug: string;
  title: string;
  theme: string;
  description: string;
  templateCode: string;
  xpReward: number;
  startsAt: string;
  endsAt: string;
}) {
  return prisma.codeJam.create({
    data: {
      ...input,
      startsAt: new Date(input.startsAt),
      endsAt: new Date(input.endsAt),
    },
  });
}

export async function submitToCodeJam(
  codeJamIdOrSlug: string,
  userId: string,
  input: { projectId: string; note?: string }
) {
  const jam = await prisma.codeJam.findFirst({
    where: {
      OR: [{ id: codeJamIdOrSlug }, { slug: codeJamIdOrSlug }],
    },
  });
  if (!jam || !jam.isActive) throw new HttpError(404, "Code Jam no disponible.");

  const project = await prisma.project.findUnique({ where: { id: input.projectId } });
  if (!project) throw new HttpError(404, "Proyecto no encontrado.");
  if (project.authorId !== userId) {
    throw new HttpError(403, "Solo puedes enviar tus propios proyectos a un Code Jam.");
  }

  // Al participar, aseguramos que el proyecto sea público para votación
  if (!project.isPublic) {
    await prisma.project.update({ where: { id: project.id }, data: { isPublic: true } });
  }

  const existing = await prisma.codeJamSubmission.findUnique({
    where: { codeJamId_userId: { codeJamId: jam.id, userId } },
  });

  const submission = await prisma.codeJamSubmission.upsert({
    where: { codeJamId_userId: { codeJamId: jam.id, userId } },
    update: { projectId: project.id, note: input.note },
    create: {
      codeJamId: jam.id,
      projectId: project.id,
      userId,
      note: input.note,
    },
  });

  const gamification = existing ? null : await awardXpAndEvaluateBadges(userId, jam.xpReward);

  return {
    submission,
    xpAwarded: existing ? 0 : jam.xpReward,
    updatedExisting: Boolean(existing),
    gamification,
  };
}
