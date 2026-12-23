import { ProgressStatus } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { HttpError } from "../../utils/httpError";
import { awardXpAndEvaluateBadges } from "../gamification/gamification.service";

export async function listTutorials(userId?: string) {
  const tutorials = await prisma.tutorial.findMany({
    where: { isPublished: true },
    orderBy: { order: "asc" },
  });

  if (!userId) {
    return tutorials.map((t) => ({ ...t, userStatus: null, completed: false }));
  }

  const progressList = await prisma.tutorialProgress.findMany({
    where: { userId },
  });
  const progressMap = new Map(progressList.map((p) => [p.tutorialId, p]));

  return tutorials.map((t) => {
    const p = progressMap.get(t.id);
    return {
      ...t,
      userStatus: p?.status ?? null,
      completed: p?.status === ProgressStatus.COMPLETED,
      completedAt: p?.completedAt ?? null,
      attempts: p?.attempts ?? 0,
    };
  });
}

export async function getTutorialByIdOrSlug(idOrSlug: string, userId?: string) {
  const tutorial = await prisma.tutorial.findFirst({
    where: {
      isPublished: true,
      OR: [{ id: idOrSlug }, { slug: idOrSlug }],
    },
  });
  if (!tutorial) {
    throw new HttpError(404, "Tutorial no encontrado.");
  }

  const progress = userId
    ? await prisma.tutorialProgress.findUnique({
        where: { userId_tutorialId: { userId, tutorialId: tutorial.id } },
      })
    : null;

  return {
    ...tutorial,
    completed: progress?.status === ProgressStatus.COMPLETED,
    progress,
  };
}

export async function completeTutorial(
  userId: string,
  tutorialIdOrSlug: string,
  submittedCode: string
) {
  const tutorial = await prisma.tutorial.findFirst({
    where: {
      isPublished: true,
      OR: [{ id: tutorialIdOrSlug }, { slug: tutorialIdOrSlug }],
    },
  });
  if (!tutorial) {
    throw new HttpError(404, "Tutorial no encontrado.");
  }

  const existing = await prisma.tutorialProgress.findUnique({
    where: { userId_tutorialId: { userId, tutorialId: tutorial.id } },
  });

  const alreadyCompleted = existing?.status === ProgressStatus.COMPLETED;

  const progress = await prisma.tutorialProgress.upsert({
    where: { userId_tutorialId: { userId, tutorialId: tutorial.id } },
    update: {
      status: ProgressStatus.COMPLETED,
      submittedCode,
      attempts: { increment: 1 },
      completedAt: existing?.completedAt ?? new Date(),
    },
    create: {
      userId,
      tutorialId: tutorial.id,
      status: ProgressStatus.COMPLETED,
      submittedCode,
      attempts: 1,
      completedAt: new Date(),
    },
  });

  const gamification = alreadyCompleted
    ? null
    : await awardXpAndEvaluateBadges(userId, tutorial.xpReward);

  return {
    progress,
    xpAwarded: alreadyCompleted ? 0 : tutorial.xpReward,
    alreadyCompleted,
    gamification,
  };
}
