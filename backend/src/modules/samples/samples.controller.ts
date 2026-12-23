import { NextFunction, Request, Response } from "express";
import { createSample, deleteSample, getSampleById, listSamples } from "./samples.service";

export async function listSamplesHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const category = typeof req.query.category === "string" ? req.query.category : undefined;
    const tag = typeof req.query.tag === "string" ? req.query.tag : undefined;
    const samples = await listSamples({ category, tag });
    res.json({ samples });
  } catch (err) {
    next(err);
  }
}

export async function getSampleHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const sample = await getSampleById(String(req.params.id));
    res.json({ sample });
  } catch (err) {
    next(err);
  }
}

export async function createSampleHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const sample = await createSample(req.body);
    res.status(201).json({ sample });
  } catch (err) {
    next(err);
  }
}

export async function deleteSampleHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await deleteSample(String(req.params.id));
    res.json(result);
  } catch (err) {
    next(err);
  }
}
