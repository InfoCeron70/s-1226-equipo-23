import { Router } from "express";
import { Role } from "@prisma/client";
import { optionalAuth, requireAuth } from "../../middlewares/auth.middleware";
import { requireRole } from "../../middlewares/role.middleware";
import { validate } from "../../middlewares/validate.middleware";
import {
  createCommentHandler,
  createHandler,
  deleteCommentHandler,
  deleteHandler,
  getByIdHandler,
  listCommentsHandler,
  listMineHandler,
  listPublicHandler,
  toggleLikeHandler,
  toggleVisibilityHandler,
  updateHandler,
} from "./projects.controller";
import {
  createCommentSchema,
  createProjectSchema,
  toggleVisibilitySchema,
  updateProjectSchema,
} from "./projects.schema";

const router = Router();

router.get("/", optionalAuth, listPublicHandler);
router.get("/public", optionalAuth, listPublicHandler);
router.get("/mine", requireAuth, listMineHandler);
router.get("/:id", optionalAuth, getByIdHandler);

router.post(
  "/",
  requireAuth,
  requireRole(Role.USER, Role.ADMIN),
  validate(createProjectSchema),
  createHandler
);
router.put(
  "/:id",
  requireAuth,
  requireRole(Role.USER, Role.ADMIN),
  validate(updateProjectSchema),
  updateHandler
);
router.patch(
  "/:id",
  requireAuth,
  requireRole(Role.USER, Role.ADMIN),
  validate(updateProjectSchema),
  updateHandler
);
router.patch(
  "/:id/visibility",
  requireAuth,
  requireRole(Role.USER, Role.ADMIN),
  validate(toggleVisibilitySchema),
  toggleVisibilityHandler
);
router.delete(
  "/:id",
  requireAuth,
  requireRole(Role.USER, Role.ADMIN),
  deleteHandler
);
router.post(
  "/:id/like",
  requireAuth,
  requireRole(Role.USER, Role.ADMIN),
  toggleLikeHandler
);

// Comentarios (Sprint 3 - BE2)
router.get("/:id/comments", optionalAuth, listCommentsHandler);
router.post(
  "/:id/comments",
  requireAuth,
  requireRole(Role.USER, Role.ADMIN),
  validate(createCommentSchema),
  createCommentHandler
);
router.delete(
  "/comments/:commentId",
  requireAuth,
  requireRole(Role.USER, Role.ADMIN),
  deleteCommentHandler
);

export default router;
