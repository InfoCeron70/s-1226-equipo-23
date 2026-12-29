import { Router } from "express";
import { Role } from "@prisma/client";
import { requireAuth } from "../../middlewares/auth.middleware";
import { requireRole } from "../../middlewares/role.middleware";
import { validate } from "../../middlewares/validate.middleware";
import {
  createCodeJamHandler,
  getCodeJamHandler,
  listCodeJamsHandler,
  submitCodeJamHandler,
} from "./codejams.controller";
import { createCodeJamSchema, submitCodeJamSchema } from "./codejams.schema";

const router = Router();

router.get("/", listCodeJamsHandler);
router.get("/:id", getCodeJamHandler);
router.post(
  "/",
  requireAuth,
  requireRole(Role.ADMIN),
  validate(createCodeJamSchema),
  createCodeJamHandler
);
router.post(
  "/:id/submit",
  requireAuth,
  requireRole(Role.USER, Role.ADMIN),
  validate(submitCodeJamSchema),
  submitCodeJamHandler
);

export default router;
