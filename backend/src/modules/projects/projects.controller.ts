import { NextFunction, Request, Response } from "express";
import {
  createProject,
  createProjectComment,
  deleteProject,
  deleteProjectComment,
  getProjectById,
  listMyProjects,
  listProjectComments,
  listPublicProjects,
  toggleProjectLike,
  updateProject,
} from "./projects.service";

export async function listPublicHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const search = typeof req.query.search === "string" ? req.query.search : undefined;
    const authorId = typeof req.query.authorId === "string" ? req.query.authorId : undefined;
    const sort = typeof req.query.sort === "string" ? req.query.sort : undefined;
    const limit = req.query.limit ? Number(req.query.limit) : undefined;
    const offset = req.query.offset ? Number(req.query.offset) : undefined;

    const projects = await listPublicProjects(req.user?.id, {
      search,
      authorId,
      sort,
      limit: Number.isFinite(limit) ? limit : undefined,
      offset: Number.isFinite(offset) ? offset : undefined,
    });
    res.json(projects);
  } catch (err) {
    next(err);
  }
}

export async function listMineHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const projects = await listMyProjects(req.user!.id);
    res.json(projects);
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

export async function toggleVisibilityHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const project = await updateProject(String(req.params.id), req.user!, {
      isPublic: req.body.isPublic,
    });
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

export async function listCommentsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const comments = await listProjectComments(String(req.params.id), req.user);
    res.json(comments);
  } catch (err) {
    next(err);
  }
}

export async function createCommentHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const comment = await createProjectComment(
      String(req.params.id),
      req.user!.id,
      req.body.content
    );
    res.status(201).json(comment);
  } catch (err) {
    next(err);
  }
}

export async function deleteCommentHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await deleteProjectComment(String(req.params.commentId), req.user!);
    res.json(result);
  } catch (err) {
    next(err);
  }
}
