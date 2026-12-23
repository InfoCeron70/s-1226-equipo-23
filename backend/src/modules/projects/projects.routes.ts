import { Router } from "express";
import { Role } from "@prisma/client";
import { optionalAuth, requireAuth } from "../../middlewares/auth.middleware";
import { requireRole } from "../../middlewares/role.middleware";
import { validate } from "../../middlewares/validate.middleware";
import {
  createHandler,
  deleteHandler,
  getByIdHandler,
  listMineHandler,
  listPublicHandler,
  toggleLikeHandler,
  updateHandler,
} from "./projects.controller";
import { createProjectSchema, updateProjectSchema } from "./projects.schema";

const router = Router();

// GET /api/projects y /api/projects/public devuelven los proyectos públicos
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
// Acepta tanto PUT (doc del frontend) como PATCH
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

export default router;
