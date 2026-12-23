import { BadgeCriteriaType } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { calculateLevelFromXp, getLevelProgress } from "../../utils/gamification";

export async function awardXpAndEvaluateBadges(userId: string, xpToAdd: number) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, xp: true, level: true },
  });
  if (!user) return null;

  let totalXp = user.xp + Math.max(0, xpToAdd);
  let level = calculateLevelFromXp(totalXp);

  await prisma.user.update({
    where: { id: userId },
    data: { xp: totalXp, level },
  });

  const [completedTutorials, projectsCount, allBadges, existingUserBadges] = await Promise.all([
    prisma.tutorialProgress.count({ where: { userId, status: "COMPLETED" } }),
    prisma.project.count({ where: { authorId: userId } }),
    prisma.badge.findMany(),
    prisma.userBadge.findMany({ where: { userId }, select: { badgeId: true } }),
  ]);

  const unlockedSet = new Set(existingUserBadges.map((ub) => ub.badgeId));
  const newlyUnlocked = [];

  for (const badge of allBadges) {
    if (unlockedSet.has(badge.id)) continue;

    let met = false;
    switch (badge.criteriaType) {
      case BadgeCriteriaType.TUTORIALS_COMPLETED:
        met = completedTutorials >= badge.criteriaValue;
        break;
      case BadgeCriteriaType.PROJECTS_CREATED:
        met = projectsCount >= badge.criteriaValue;
        break;
      case BadgeCriteriaType.XP_REACHED:
        met = totalXp >= badge.criteriaValue;
        break;
      case BadgeCriteriaType.LEVEL_REACHED:
        met = level >= badge.criteriaValue;
        break;
    }

    if (met) {
      await prisma.userBadge.create({
        data: { userId, badgeId: badge.id },
      });
      unlockedSet.add(badge.id);
      totalXp += badge.xpBonus;
      level = calculateLevelFromXp(totalXp);
      newlyUnlocked.push({
        slug: badge.slug,
        name: badge.name,
        description: badge.description,
        icon: badge.icon,
        xpBonus: badge.xpBonus,
      });
    }
  }

  if (newlyUnlocked.length > 0) {
    await prisma.user.update({
      where: { id: userId },
      data: { xp: totalXp, level },
    });
  }

  return {
    ...getLevelProgress(totalXp),
    newlyUnlockedBadges: newlyUnlocked,
  };
}

export async function listAllBadges() {
  return prisma.badge.findMany({
    orderBy: [{ criteriaType: "asc" }, { criteriaValue: "asc" }],
  });
}

export async function getUserGamification(userId: string) {
  const [user, userBadges, allBadges] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, username: true, xp: true, level: true },
    }),
    prisma.userBadge.findMany({
      where: { userId },
      include: { badge: true },
      orderBy: { unlockedAt: "desc" },
    }),
    prisma.badge.findMany(),
  ]);

  if (!user) return null;

  return {
    ...getLevelProgress(user.xp),
    unlockedCount: userBadges.length,
    totalBadges: allBadges.length,
    badges: userBadges.map((ub) => ({
      id: ub.badge.id,
      slug: ub.badge.slug,
      name: ub.badge.name,
      description: ub.badge.description,
      icon: ub.badge.icon,
      unlockedAt: ub.unlockedAt,
    })),
  };
}
