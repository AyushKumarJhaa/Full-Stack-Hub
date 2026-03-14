import { Router } from "express";
import { db, projectsTable, analysisResultsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/list", async (req: AuthRequest, res) => {
  try {
    const projects = await db.select().from(projectsTable)
      .where(eq(projectsTable.userId, req.userId!));

    const reports = [];
    for (const project of projects) {
      if (project.status === "completed") {
        const [analysis] = await db.select().from(analysisResultsTable)
          .where(eq(analysisResultsTable.projectId, project.id)).limit(1);
        if (analysis) {
          reports.push({
            id: analysis.id,
            projectId: project.id,
            projectName: project.name,
            qualityScore: analysis.qualityScore,
            issueCount: (analysis.issues as any[]).length,
            vulnerabilityCount: (analysis.securityVulnerabilities as any[]).length,
            generatedAt: analysis.analyzedAt,
          });
        }
      }
    }
    res.json(reports);
  } catch (err) {
    console.error("List reports error:", err);
    res.status(500).json({ error: "Internal error" });
  }
});

router.get("/:projectId", async (req: AuthRequest, res) => {
  try {
    const projectId = parseInt(req.params.projectId);
    const [project] = await db.select().from(projectsTable)
      .where(eq(projectsTable.id, projectId)).limit(1);
    if (!project || project.userId !== req.userId) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    const [analysis] = await db.select().from(analysisResultsTable)
      .where(eq(analysisResultsTable.projectId, projectId)).limit(1);
    if (!analysis) {
      res.status(404).json({ error: "Not found", message: "No analysis for this project" });
      return;
    }

    res.json({
      id: analysis.id,
      projectId,
      project,
      analysis,
      generatedAt: analysis.analyzedAt,
    });
  } catch (err) {
    console.error("Get report error:", err);
    res.status(500).json({ error: "Internal error" });
  }
});

export default router;
