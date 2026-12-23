import { Router } from "express";
import { Role } from "@prisma/client";
import { requireAuth } from "../../middlewares/auth.middleware";
import { requireRole } from "../../middlewares/role.middleware";
import { validate } from "../../middlewares/validate.middleware";
import {
  createSampleHandler,
  deleteSampleHandler,
  getSampleHandler,
  listSamplesHandler,
} from "./samples.controller";
import { createSampleSchema } from "./samples.schema";

const router = Router();

router.get("/", listSamplesHandler);
router.get("/:id", getSampleHandler);
router.post("/", requireAuth, requireRole(Role.ADMIN), validate(createSampleSchema), createSampleHandler);
router.delete("/:id", requireAuth, requireRole(Role.ADMIN), deleteSampleHandler);

export default router;
