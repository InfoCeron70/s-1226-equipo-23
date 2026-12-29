import { Router } from "express";
import { creatorsRankingHandler, projectsRankingHandler } from "./ranking.controller";

const router = Router();

router.get("/", projectsRankingHandler);
router.get("/projects", projectsRankingHandler);
router.get("/creators", creatorsRankingHandler);

export default router;
