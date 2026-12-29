import { NextFunction, Request, Response } from "express";
import { getCreatorsRanking, getProjectsRanking } from "./ranking.service";

export async function projectsRankingHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const limit = req.query.limit ? Number(req.query.limit) : 20;
    const ranked = await getProjectsRanking(Number.isFinite(limit) ? limit : 20);
    res.json(ranked);
  } catch (err) {
    next(err);
  }
}

export async function creatorsRankingHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const limit = req.query.limit ? Number(req.query.limit) : 20;
    const ranked = await getCreatorsRanking(Number.isFinite(limit) ? limit : 20);
    res.json(ranked);
  } catch (err) {
    next(err);
  }
}
