import { Router } from "express";
import { db, projectsTable, analysisResultsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth.js";
import { openai } from "@workspace/integrations-openai-ai-server";

const router = Router();
router.use(requireAuth);

function detectLanguage(code: string, filename?: string): string {
  if (filename) {
    const ext = filename.split(".").pop()?.toLowerCase();
    const extMap: Record<string, string> = {
      js: "javascript", ts: "typescript", py: "python", java: "java",
      cpp: "cpp", c: "c", cs: "csharp", go: "go", rb: "ruby",
      php: "php", rs: "rust", swift: "swift", kt: "kotlin",
      sql: "sql", sh: "bash", html: "html", css: "css", jsx: "javascript", tsx: "typescript"
    };
    if (ext && extMap[ext]) return extMap[ext];
  }
  if (code.includes("def ") && code.includes(":")) return "python";
  if (code.includes("function") || code.includes("const ") || code.includes("let ")) return "javascript";
  if (code.includes("public class") || code.includes("System.out")) return "java";
  if (code.includes("package main") || code.includes("func ")) return "go";
  return "unknown";
}

function performStaticAnalysis(code: string, language: string): {
  issues: any[]; securityVulnerabilities: any[];
} {
  const issues: any[] = [];
  const securityVulnerabilities: any[] = [];
  const lines = code.split("\n");

  // Security patterns
  const securityPatterns = [
    { pattern: /eval\s*\(/, type: "code-injection", title: "eval() Usage Detected", desc: "Using eval() can execute arbitrary code and lead to code injection vulnerabilities.", severity: "critical", cwe: "CWE-95", remediation: "Replace eval() with safer alternatives like JSON.parse() for parsing JSON, or Function() with strict input validation." },
    { pattern: /SELECT\s+.*\+\s*(?:req|request|params|query|input|user)/i, type: "sql-injection", title: "Potential SQL Injection", desc: "Concatenating user input directly into SQL queries.", severity: "critical", cwe: "CWE-89", remediation: "Use parameterized queries or prepared statements. Never concatenate user input into SQL." },
    { pattern: /innerHTML\s*=/, type: "xss", title: "innerHTML Assignment Detected", desc: "Direct innerHTML assignment can lead to XSS vulnerabilities.", severity: "high", cwe: "CWE-79", remediation: "Use textContent for plain text, or sanitize HTML before assigning to innerHTML." },
    { pattern: /document\.write\(/, type: "xss", title: "document.write() Usage", desc: "document.write() can lead to XSS vulnerabilities.", severity: "high", cwe: "CWE-79", remediation: "Use DOM manipulation methods like createElement and appendChild instead." },
    { pattern: /(password|secret|api_key|apikey|token|auth_key)\s*=\s*['"`][^'"` ]{6,}/i, type: "hardcoded-secret", title: "Hardcoded Secret Detected", desc: "Credentials or secrets appear to be hardcoded in the source code.", severity: "critical", cwe: "CWE-798", remediation: "Store secrets in environment variables or a secure vault. Never hardcode credentials." },
    { pattern: /http:\/\//i, type: "insecure-http", title: "Insecure HTTP URL", desc: "Using HTTP instead of HTTPS exposes data to interception.", severity: "medium", cwe: "CWE-319", remediation: "Use HTTPS URLs for all external communications to ensure data is encrypted in transit." },
    { pattern: /md5|MD5/, type: "weak-crypto", title: "Weak Cryptographic Hash (MD5)", desc: "MD5 is a cryptographically weak hash function.", severity: "high", cwe: "CWE-327", remediation: "Replace MD5 with SHA-256 or stronger cryptographic hash functions for security-sensitive operations." },
    { pattern: /Math\.random\(\)/, type: "weak-random", title: "Weak Random Number Generator", desc: "Math.random() is not cryptographically secure.", severity: "medium", cwe: "CWE-338", remediation: "Use crypto.getRandomValues() or crypto.randomBytes() for security-sensitive randomness." },
    { pattern: /exec\s*\(|spawn\s*\(|child_process/, type: "command-injection", title: "Potential Command Injection", desc: "Shell command execution may be vulnerable to command injection.", severity: "critical", cwe: "CWE-78", remediation: "Validate and sanitize all inputs before passing to shell commands. Use allowlists." },
    { pattern: /console\.log\(.*(?:password|secret|token|key)/i, type: "sensitive-log", title: "Sensitive Data in Logs", desc: "Sensitive data is being written to logs.", severity: "medium", cwe: "CWE-532", remediation: "Never log sensitive data. Mask or redact sensitive fields before logging." },
  ];

  lines.forEach((line, idx) => {
    securityPatterns.forEach((p) => {
      if (p.pattern.test(line)) {
        securityVulnerabilities.push({
          id: `sec-${idx}-${p.type}`,
          type: p.type,
          severity: p.severity,
          line: idx + 1,
          title: p.title,
          description: p.desc,
          cwe: p.cwe,
          remediation: p.remediation,
        });
      }
    });
  });

  // Code quality issues
  const qualityPatterns = [
    { pattern: /var\s+/, type: "warning", msg: "Use of 'var' detected", desc: "Prefer 'const' or 'let' over 'var' for better scoping and predictability.", suggestion: "Replace 'var' with 'const' for values that won't change, or 'let' for mutable variables." },
    { pattern: /==(?!=)/, type: "warning", msg: "Loose equality check (==)", desc: "Using == instead of === can lead to unexpected type coercions.", suggestion: "Use === for strict equality comparison." },
    { pattern: /console\.log\(/, type: "info", msg: "Debug console.log found", desc: "Console.log statements should be removed from production code.", suggestion: "Remove console.log or replace with a proper logging framework." },
    { pattern: /TODO:|FIXME:|HACK:|XXX:/, type: "warning", msg: "TODO/FIXME comment found", desc: "Outstanding code issues marked with TODO or FIXME comments.", suggestion: "Address these issues before deploying to production." },
    { pattern: /catch\s*\(\w*\)\s*\{\s*\}/, type: "error", msg: "Empty catch block", desc: "Empty catch blocks swallow errors silently, making debugging difficult.", suggestion: "Handle errors appropriately in catch blocks or at minimum log them." },
    { pattern: /\bany\b/, type: "warning", msg: "TypeScript 'any' type used", desc: "Using 'any' bypasses TypeScript type checking.", suggestion: "Use specific types instead of 'any' to maintain type safety." },
    { pattern: /setTimeout\s*\(\s*function|\bsetTimeout\b.*\b0\b/, type: "warning", msg: "setTimeout usage detected", desc: "setTimeout for async operations may indicate a code smell.", suggestion: "Consider using Promises or async/await instead of setTimeout for async operations." },
    { pattern: /\bdelete\b\s+\w+\.\w+/, type: "warning", msg: "delete operator used", desc: "The delete operator can cause performance issues.", suggestion: "Consider setting the property to undefined or using a Map instead." },
  ];

  lines.forEach((line, idx) => {
    qualityPatterns.forEach((p) => {
      if (p.pattern.test(line)) {
        const severity = p.type === "error" ? "high" : p.type === "warning" ? "medium" : "low";
        issues.push({
          id: `issue-${idx}-${p.msg.replace(/\s+/g, "-").toLowerCase()}`,
          type: p.type,
          severity,
          line: idx + 1,
          message: p.msg,
          description: p.desc,
          suggestion: p.suggestion,
          code: line.trim(),
        });
      }
    });
  });

  // Check for very long lines
  lines.forEach((line, idx) => {
    if (line.length > 120) {
      issues.push({
        id: `issue-${idx}-long-line`,
        type: "warning",
        severity: "low",
        line: idx + 1,
        message: `Line too long (${line.length} chars)`,
        description: "Lines over 120 characters reduce code readability.",
        suggestion: "Break long lines into multiple shorter lines.",
        code: line.trim().slice(0, 80) + "...",
      });
    }
  });

  // Check for deeply nested code
  let maxDepth = 0;
  let currentDepth = 0;
  let maxDepthLine = 0;
  lines.forEach((line, idx) => {
    currentDepth += (line.match(/\{/g) || []).length;
    currentDepth -= (line.match(/\}/g) || []).length;
    if (currentDepth > maxDepth) {
      maxDepth = currentDepth;
      maxDepthLine = idx + 1;
    }
  });
  if (maxDepth > 4) {
    issues.push({
      id: "issue-deep-nesting",
      type: "warning",
      severity: "medium",
      line: maxDepthLine,
      message: `Deep nesting detected (depth: ${maxDepth})`,
      description: "Deeply nested code is harder to read, test, and maintain.",
      suggestion: "Refactor using early returns, guard clauses, or extract nested code into separate functions.",
      code: "",
    });
  }

  return { issues, securityVulnerabilities };
}

function calculateScores(code: string, issues: any[], vulns: any[]): {
  qualityScore: number; securityScore: number; maintainabilityScore: number; performanceScore: number;
} {
  const lines = code.split("\n").length;
  let qualityScore = 100;
  let securityScore = 100;

  issues.forEach((i) => {
    if (i.severity === "critical") qualityScore -= 15;
    else if (i.severity === "high") qualityScore -= 10;
    else if (i.severity === "medium") qualityScore -= 5;
    else qualityScore -= 2;
  });

  vulns.forEach((v) => {
    if (v.severity === "critical") securityScore -= 25;
    else if (v.severity === "high") securityScore -= 15;
    else if (v.severity === "medium") securityScore -= 8;
    else securityScore -= 3;
  });

  const commentDensity = (code.match(/\/\/|#|\/\*/g) || []).length / Math.max(lines, 1);
  const maintainabilityScore = Math.min(100, Math.max(0, 70 + commentDensity * 100 - issues.filter(i => i.severity === "high").length * 5));
  const performanceScore = Math.min(100, Math.max(0, 90 - issues.filter(i => i.type === "warning").length * 3));

  return {
    qualityScore: Math.max(0, Math.min(100, qualityScore)),
    securityScore: Math.max(0, Math.min(100, securityScore)),
    maintainabilityScore: Math.round(maintainabilityScore),
    performanceScore: Math.round(performanceScore),
  };
}

router.post("/analyze", async (req: AuthRequest, res) => {
  try {
    const { projectId, code, language, filename } = req.body;
    if (!projectId || !code) {
      res.status(400).json({ error: "Bad request", message: "projectId and code are required" });
      return;
    }

    const [project] = await db.select().from(projectsTable)
      .where(and(eq(projectsTable.id, projectId), eq(projectsTable.userId, req.userId!)))
      .limit(1);
    if (!project) {
      res.status(404).json({ error: "Not found", message: "Project not found" });
      return;
    }

    await db.update(projectsTable).set({ status: "analyzing", codeContent: code, language }).where(eq(projectsTable.id, projectId));

    const detectedLang = language || detectLanguage(code, filename);
    const { issues, securityVulnerabilities } = performStaticAnalysis(code, detectedLang);
    const scores = calculateScores(code, issues, securityVulnerabilities);
    const linesOfCode = code.split("\n").filter((l: string) => l.trim()).length;

    // Get AI suggestions
    let aiSuggestions: string[] = [];
    let summary = "";
    try {
      const aiResponse = await openai.chat.completions.create({
        model: "gpt-5.2",
        max_completion_tokens: 1500,
        messages: [
          {
            role: "system",
            content: `You are an expert code reviewer. Analyze the provided ${detectedLang} code and provide:
1. A 2-3 sentence summary of the code quality
2. 5 specific improvement suggestions

Respond in JSON format: {"summary": "...", "suggestions": ["...", "...", "...", "...", "..."]}`
          },
          {
            role: "user",
            content: `Analyze this ${detectedLang} code:\n\n\`\`\`${detectedLang}\n${code.slice(0, 3000)}\n\`\`\`\n\nFound ${issues.length} quality issues and ${securityVulnerabilities.length} security vulnerabilities.`
          }
        ],
      });

      const aiText = aiResponse.choices[0]?.message?.content || "";
      try {
        const jsonMatch = aiText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          aiSuggestions = parsed.suggestions || [];
          summary = parsed.summary || "";
        }
      } catch {
        aiSuggestions = ["Improve error handling throughout the codebase", "Add comprehensive unit tests", "Document public APIs and functions", "Review and update dependencies regularly"];
        summary = `The code has ${issues.length} quality issues and ${securityVulnerabilities.length} security vulnerabilities that should be addressed.`;
      }
    } catch (aiErr) {
      console.error("AI analysis error:", aiErr);
      aiSuggestions = ["Add proper error handling", "Write unit tests for critical functions", "Use TypeScript for better type safety", "Follow SOLID principles", "Add input validation"];
      summary = `Analysis found ${issues.length} issues and ${securityVulnerabilities.length} security vulnerabilities.`;
    }

    const [existingAnalysis] = await db.select().from(analysisResultsTable)
      .where(eq(analysisResultsTable.projectId, projectId)).limit(1);

    let analysisResult;
    const analysisData = {
      qualityScore: scores.qualityScore,
      securityScore: scores.securityScore,
      maintainabilityScore: scores.maintainabilityScore,
      performanceScore: scores.performanceScore,
      issues,
      securityVulnerabilities,
      suggestions: aiSuggestions,
      summary,
      linesOfCode,
    };

    if (existingAnalysis) {
      [analysisResult] = await db.update(analysisResultsTable)
        .set({ ...analysisData, analyzedAt: new Date() })
        .where(eq(analysisResultsTable.id, existingAnalysis.id))
        .returning();
    } else {
      [analysisResult] = await db.insert(analysisResultsTable)
        .values({ projectId, ...analysisData })
        .returning();
    }

    await db.update(projectsTable).set({
      status: "completed",
      qualityScore: scores.qualityScore,
      updatedAt: new Date(),
    }).where(eq(projectsTable.id, projectId));

    res.json(analysisResult);
  } catch (err) {
    console.error("Analysis error:", err);
    res.status(500).json({ error: "Internal error", message: "Analysis failed" });
  }
});

router.get("/results/:projectId", async (req: AuthRequest, res) => {
  try {
    const projectId = parseInt(req.params.projectId);
    const [project] = await db.select().from(projectsTable)
      .where(and(eq(projectsTable.id, projectId), eq(projectsTable.userId, req.userId!)))
      .limit(1);
    if (!project) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    const [result] = await db.select().from(analysisResultsTable)
      .where(eq(analysisResultsTable.projectId, projectId))
      .limit(1);
    if (!result) {
      res.status(404).json({ error: "Not found", message: "No analysis results yet" });
      return;
    }
    res.json(result);
  } catch (err) {
    console.error("Get results error:", err);
    res.status(500).json({ error: "Internal error" });
  }
});

export default router;
