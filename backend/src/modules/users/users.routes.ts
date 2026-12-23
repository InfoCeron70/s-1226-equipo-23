import { Router } from "express";
import { Role } from "@prisma/client";
import { requireAuth } from "../../middlewares/auth.middleware";
import { requireRole } from "../../middlewares/role.middleware";
import { validate } from "../../middlewares/validate.middleware";
import {
  getMyBadgesHandler,
  getMyProfileHandler,
  getMyProjectsAliasHandler,
  listUsersHandler,
  updateMyProfileHandler,
  updateUserRoleHandler,
} from "./users.controller";
import { updateProfileSchema, updateRoleSchema } from "./users.schema";

const router = Router();

router.get("/me/profile", requireAuth, getMyProfileHandler);
router.patch("/me", requireAuth, validate(updateProfileSchema), updateMyProfileHandler);
// Aliases alineados con 02 CodeVibe_Backend_Endpoints.docx
router.get("/me/badges", requireAuth, getMyBadgesHandler);
router.get("/me/projects", requireAuth, getMyProjectsAliasHandler);

// Rutas de administración alineadas con AdminView.tsx del PR #8
router.get("/", requireAuth, requireRole(Role.ADMIN), listUsersHandler);
router.patch(
  "/:id/role",
  requireAuth,
  requireRole(Role.ADMIN),
  validate(updateRoleSchema),
  updateUserRoleHandler
);

export default router;
