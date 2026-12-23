import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware";
import { getBadgesHandler, getMyGamificationHandler } from "./gamification.controller";

const router = Router();

router.get("/badges", getBadgesHandler);
router.get("/me", requireAuth, getMyGamificationHandler);

export default router;
