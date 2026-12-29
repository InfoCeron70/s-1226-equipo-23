import { NextFunction, Request, Response } from "express";
import { prisma } from "../../config/prisma";
import { listMyProjects } from "../projects/projects.service";
import {
  getPublicUserProfile,
  getUserProfile,
  listUsersForAdmin,
  updateMyProfile,
  updateUserRole,
} from "./users.service";

export async function getMyProfileHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const profile = await getUserProfile(req.user!.id);
    res.json({ profile });
  } catch (err) {
    next(err);
  }
}

export async function getPublicProfileHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const profile = await getPublicUserProfile(String(req.params.usernameOrId));
    res.json(profile);
  } catch (err) {
    next(err);
  }
}

export async function updateMyProfileHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await updateMyProfile(req.user!.id, req.body);
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

export async function getMyBadgesHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const [allBadges, userBadges] = await Promise.all([
      prisma.badge.findMany({ orderBy: [{ criteriaType: "asc" }, { criteriaValue: "asc" }] }),
      prisma.userBadge.findMany({ where: { userId: req.user!.id } }),
    ]);
    const unlockedMap = new Map(userBadges.map((ub) => [ub.badgeId, ub.unlockedAt]));

    const badges = allBadges.map((b) => ({
      id: b.id,
      slug: b.slug,
      name: b.name,
      description: b.description,
      icon: b.icon,
      xpBonus: b.xpBonus,
      criteriaType: b.criteriaType,
      criteriaValue: b.criteriaValue,
      unlocked: unlockedMap.has(b.id),
      unlockedAt: unlockedMap.get(b.id) ?? null,
    }));

    res.json(badges);
  } catch (err) {
    next(err);
  }
}

export async function getMyProjectsAliasHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const projects = await listMyProjects(req.user!.id);
    res.json(projects);
  } catch (err) {
    next(err);
  }
}

export async function listUsersHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const users = await listUsersForAdmin();
    res.json(users);
  } catch (err) {
    next(err);
  }
}

export async function updateUserRoleHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await updateUserRole(String(req.params.id), req.body.role);
    res.json({ user });
  } catch (err) {
    next(err);
  }
}
