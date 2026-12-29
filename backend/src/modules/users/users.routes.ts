import { Router } from "express";
import { Role } from "@prisma/client";
import { requireAuth } from "../../middlewares/auth.middleware";
import { requireRole } from "../../middlewares/role.middleware";
import { validate } from "../../middlewares/validate.middleware";
import {
  getMyBadgesHandler,
  getMyProfileHandler,
  getMyProjectsAliasHandler,
  getPublicProfileHandler,
  listUsersHandler,
  updateMyProfileHandler,
  updateUserRoleHandler,
} from "./users.controller";
import { updateProfileSchema, updateRoleSchema } from "./users.schema";

const router = Router();

router.get("/me/profile", requireAuth, getMyProfileHandler);
router.patch("/me", requireAuth, validate(updateProfileSchema), updateMyProfileHandler);
router.get("/me/badges", requireAuth, getMyBadgesHandler);
router.get("/me/projects", requireAuth, getMyProjectsAliasHandler);

// Perfil público de usuario (Sprint 3 - BE1)
router.get("/:usernameOrId/profile", getPublicProfileHandler);

// Administración (PR #8 AdminView.tsx)
router.get("/", requireAuth, requireRole(Role.ADMIN), listUsersHandler);
router.patch(
  "/:id/role",
  requireAuth,
  requireRole(Role.ADMIN),
  validate(updateRoleSchema),
  updateUserRoleHandler
);

export default router;
