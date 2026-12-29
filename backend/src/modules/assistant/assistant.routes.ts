import { Router } from "express";
import { Role } from "@prisma/client";
import { requireAuth } from "../../middlewares/auth.middleware";
import { requireRole } from "../../middlewares/role.middleware";
import { assistantLimiter } from "../../middlewares/rateLimit.middleware";
import { validate } from "../../middlewares/validate.middleware";
import { askTutorHandler, evaluateCodeHandler } from "./assistant.controller";
import { askTutorSchema, evaluateCodeSchema } from "./assistant.schema";

const router = Router();

router.post(
  "/tutor",
  requireAuth,
  requireRole(Role.USER, Role.ADMIN),
  assistantLimiter,
  validate(askTutorSchema),
  askTutorHandler
);

router.post(
  "/suggest",
  requireAuth,
  requireRole(Role.USER, Role.ADMIN),
  assistantLimiter,
  validate(askTutorSchema),
  askTutorHandler
);

// Evaluación de creatividad y buenas prácticas (Sprint 3 - IA)
router.post(
  "/evaluate",
  requireAuth,
  requireRole(Role.USER, Role.ADMIN),
  assistantLimiter,
  validate(evaluateCodeSchema),
  evaluateCodeHandler
);

export default router;
