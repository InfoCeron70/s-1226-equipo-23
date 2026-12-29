import { NextFunction, Request, Response } from "express";
import {
  createCodeJam,
  getCodeJamByIdOrSlug,
  listCodeJams,
  submitToCodeJam,
} from "./codejams.service";

export async function listCodeJamsHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const jams = await listCodeJams();
    res.json(jams);
  } catch (err) {
    next(err);
  }
}

export async function getCodeJamHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const jam = await getCodeJamByIdOrSlug(String(req.params.id));
    res.json(jam);
  } catch (err) {
    next(err);
  }
}

export async function createCodeJamHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const jam = await createCodeJam(req.body);
    res.status(201).json(jam);
  } catch (err) {
    next(err);
  }
}

export async function submitCodeJamHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await submitToCodeJam(String(req.params.id), req.user!.id, req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}
