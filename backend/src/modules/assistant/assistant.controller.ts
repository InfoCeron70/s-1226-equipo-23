import { NextFunction, Request, Response } from "express";
import { askTutor, evaluateCreativity } from "./assistant.service";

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

export async function evaluateCodeHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await evaluateCreativity(req.body.code);
    res.json(result);
  } catch (err) {
    next(err);
  }
}
