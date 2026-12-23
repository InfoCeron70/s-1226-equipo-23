import { Router } from "express";
import { Role } from "@prisma/client";
import { optionalAuth, requireAuth } from "../../middlewares/auth.middleware";
import { requireRole } from "../../middlewares/role.middleware";
import { validate } from "../../middlewares/validate.middleware";
import {
  completeTutorialHandler,
  getTutorialHandler,
  listTutorialsHandler,
} from "./tutorials.controller";
import { completeTutorialSchema } from "./tutorials.schema";

const router = Router();

router.get("/", optionalAuth, listTutorialsHandler);
router.get("/:slug", optionalAuth, getTutorialHandler);
router.post(
  "/:id/complete",
  requireAuth,
  requireRole(Role.USER, Role.ADMIN),
  validate(completeTutorialSchema),
  completeTutorialHandler
);

export default router;
