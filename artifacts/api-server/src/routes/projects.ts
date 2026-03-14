import { Router } from "express";
import { db, projectsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/", async (req: AuthRequest, res) => {
  try {
    const projects = await db.select().from(projectsTable).where(eq(projectsTable.userId, req.userId!));
    res.json(projects);
  } catch (err) {
    console.error("List projects error:", err);
    res.status(500).json({ error: "Internal error" });
  }
});

router.post("/", async (req: AuthRequest, res) => {
  try {
    const { name, description, language, sourceType, sourceUrl, codeContent } = req.body;
    if (!name || !sourceType) {
      res.status(400).json({ error: "Bad request", message: "Name and sourceType are required" });
      return;
    }
    const [project] = await db.insert(projectsTable).values({
      userId: req.userId!,
      name,
      description,
      language,
      sourceType,
      sourceUrl,
      codeContent,
      status: "pending",
    }).returning();
    res.status(201).json(project);
  } catch (err) {
    console.error("Create project error:", err);
    res.status(500).json({ error: "Internal error" });
  }
});

router.get("/:id", async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id);
    const [project] = await db.select().from(projectsTable)
      .where(and(eq(projectsTable.id, id), eq(projectsTable.userId, req.userId!)))
      .limit(1);
    if (!project) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json(project);
  } catch (err) {
    console.error("Get project error:", err);
    res.status(500).json({ error: "Internal error" });
  }
});

router.delete("/:id", async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(projectsTable)
      .where(and(eq(projectsTable.id, id), eq(projectsTable.userId, req.userId!)));
    res.json({ success: true, message: "Project deleted" });
  } catch (err) {
    console.error("Delete project error:", err);
    res.status(500).json({ error: "Internal error" });
  }
});

export default router;
