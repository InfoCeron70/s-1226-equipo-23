import { NextFunction, Request, Response } from "express";
import {
  createProject,
  deleteProject,
  getProjectById,
  listMyProjects,
  listPublicProjects,
  toggleProjectLike,
  updateProject,
} from "./projects.service";

export async function listPublicHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const projects = await listPublicProjects(req.user?.id);
    res.json({ projects });
  } catch (err) {
    next(err);
  }
}

export async function listMineHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const projects = await listMyProjects(req.user!.id);
    res.json({ projects });
  } catch (err) {
    next(err);
  }
}

export async function getByIdHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const project = await getProjectById(String(req.params.id), req.user);
    res.json({ project });
  } catch (err) {
    next(err);
  }
}

export async function createHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await createProject(req.user!.id, req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function updateHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const project = await updateProject(String(req.params.id), req.user!, req.body);
    res.json({ project });
  } catch (err) {
    next(err);
  }
}

export async function deleteHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await deleteProject(String(req.params.id), req.user!);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function toggleLikeHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await toggleProjectLike(String(req.params.id), req.user!.id);
    res.json(result);
  } catch (err) {
    next(err);
  }
}
