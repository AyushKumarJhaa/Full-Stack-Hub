import { Router } from "express";
import { db, chatMessagesTable, projectsTable, analysisResultsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth.js";
import { openai } from "@workspace/integrations-openai-ai-server";

const router = Router();
router.use(requireAuth);

router.post("/chat", async (req: AuthRequest, res) => {
  try {
    const { message, projectId, codeContext } = req.body;
    if (!message) {
      res.status(400).json({ error: "Bad request", message: "Message is required" });
      return;
    }

    // Store user message
    await db.insert(chatMessagesTable).values({
      userId: req.userId!,
      projectId: projectId || null,
      role: "user",
      content: message,
    });

    // Build context from project/analysis if provided
    let systemContext = `You are an expert AI code review assistant called CodeAnalyzer AI. Help developers understand and improve their code. Be concise, practical, and provide actionable advice. Use code examples when helpful.`;

    if (projectId) {
      try {
        const [project] = await db.select().from(projectsTable)
          .where(and(eq(projectsTable.id, projectId), eq(projectsTable.userId, req.userId!)))
          .limit(1);
        if (project) {
          systemContext += `\n\nUser's project: "${project.name}" (${project.language || "unknown language"})`;
          if (project.codeContent) {
            systemContext += `\n\nCode snippet:\n\`\`\`${project.language || ""}\n${project.codeContent.slice(0, 2000)}\n\`\`\``;
          }

          const [analysis] = await db.select().from(analysisResultsTable)
            .where(eq(analysisResultsTable.projectId, projectId)).limit(1);
          if (analysis) {
            systemContext += `\n\nAnalysis results: Quality Score: ${analysis.qualityScore}, Security Score: ${analysis.securityScore}, ${(analysis.issues as any[]).length} issues found, ${(analysis.securityVulnerabilities as any[]).length} security vulnerabilities.`;
          }
        }
      } catch (e) {
        // ignore context errors
      }
    }

    if (codeContext) {
      systemContext += `\n\nAdditional code context provided:\n${codeContext.slice(0, 1000)}`;
    }

    const aiResponse = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 2048,
      messages: [
        { role: "system", content: systemContext },
        { role: "user", content: message },
      ],
    });

    const assistantMessage = aiResponse.choices[0]?.message?.content || "I couldn't generate a response. Please try again.";

    await db.insert(chatMessagesTable).values({
      userId: req.userId!,
      projectId: projectId || null,
      role: "assistant",
      content: assistantMessage,
    });

    res.json({ message: assistantMessage, suggestions: [] });
  } catch (err) {
    console.error("AI chat error:", err);
    res.status(500).json({ error: "Internal error", message: "AI chat failed" });
  }
});

router.get("/history/:projectId", async (req: AuthRequest, res) => {
  try {
    const projectId = parseInt(req.params.projectId);
    const messages = await db.select().from(chatMessagesTable)
      .where(and(eq(chatMessagesTable.projectId, projectId), eq(chatMessagesTable.userId, req.userId!)));
    res.json(messages);
  } catch (err) {
    console.error("Chat history error:", err);
    res.status(500).json({ error: "Internal error" });
  }
});

export default router;
