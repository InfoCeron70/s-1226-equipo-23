import { NextFunction, Request, Response } from "express";
import { completeTutorial, getTutorialByIdOrSlug, listTutorials } from "./tutorials.service";

export async function listTutorialsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const tutorials = await listTutorials(req.user?.id);
    res.json({ tutorials });
  } catch (err) {
    next(err);
  }
}

export async function getTutorialHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const tutorial = await getTutorialByIdOrSlug(String(req.params.slug), req.user?.id);
    res.json({ tutorial });
  } catch (err) {
    next(err);
  }
}

export async function completeTutorialHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await completeTutorial(
      req.user!.id,
      String(req.params.id),
      req.body.submittedCode
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
}
