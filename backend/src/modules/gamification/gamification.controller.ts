import { NextFunction, Request, Response } from "express";
import { HttpError } from "../../utils/httpError";
import { getUserGamification, listAllBadges } from "./gamification.service";

export async function getBadgesHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const badges = await listAllBadges();
    res.json({ badges });
  } catch (err) {
    next(err);
  }
}

export async function getMyGamificationHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await getUserGamification(req.user!.id);
    if (!data) throw new HttpError(404, "Usuario no encontrado.");
    res.json(data);
  } catch (err) {
    next(err);
  }
}
