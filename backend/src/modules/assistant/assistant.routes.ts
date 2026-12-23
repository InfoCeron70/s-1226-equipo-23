import { Router } from "express";
import { Role } from "@prisma/client";
import { requireAuth } from "../../middlewares/auth.middleware";
import { requireRole } from "../../middlewares/role.middleware";
import { assistantLimiter } from "../../middlewares/rateLimit.middleware";
import { validate } from "../../middlewares/validate.middleware";
import { askTutorHandler } from "./assistant.controller";
import { askTutorSchema } from "./assistant.schema";

const router = Router();

router.post(
  "/tutor",
  requireAuth,
  requireRole(Role.USER, Role.ADMIN),
  assistantLimiter,
  validate(askTutorSchema),
  askTutorHandler
);

// Alias alineado con 02 CodeVibe_Backend_Endpoints.docx
router.post(
  "/suggest",
  requireAuth,
  requireRole(Role.USER, Role.ADMIN),
  assistantLimiter,
  validate(askTutorSchema),
  askTutorHandler
);

export default router;
