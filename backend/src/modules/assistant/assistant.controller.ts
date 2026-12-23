import { NextFunction, Request, Response } from "express";
import { askTutor } from "./assistant.service";

export async function askTutorHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await askTutor(req.user!.id, {
      prompt: req.body.prompt,
      codeContext: req.body.codeContext ?? req.body.code,
      errorContext: req.body.errorContext,
      tutorialId: req.body.tutorialId,
      hintLevel: req.body.hintLevel,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
}
