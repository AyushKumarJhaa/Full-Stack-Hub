import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import projectsRouter from "./projects.js";
import analysisRouter from "./analysis.js";
import aiRouter from "./ai.js";
import reportsRouter from "./reports.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/projects", projectsRouter);
router.use("/analysis", analysisRouter);
router.use("/ai", aiRouter);
router.use("/reports", reportsRouter);

export default router;
