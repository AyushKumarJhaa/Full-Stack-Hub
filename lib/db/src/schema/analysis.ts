import { pgTable, serial, integer, real, jsonb, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { projectsTable } from "./projects";

export const analysisResultsTable = pgTable("analysis_results", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  qualityScore: real("quality_score").notNull().default(0),
  securityScore: real("security_score").notNull().default(0),
  maintainabilityScore: real("maintainability_score").notNull().default(0),
  performanceScore: real("performance_score").notNull().default(0),
  issues: jsonb("issues").notNull().default([]),
  securityVulnerabilities: jsonb("security_vulnerabilities").notNull().default([]),
  suggestions: jsonb("suggestions").notNull().default([]),
  summary: text("summary").notNull().default(""),
  linesOfCode: integer("lines_of_code").default(0),
  analyzedAt: timestamp("analyzed_at").defaultNow().notNull(),
});

export const insertAnalysisSchema = createInsertSchema(analysisResultsTable).omit({ id: true, analyzedAt: true });
export type InsertAnalysis = z.infer<typeof insertAnalysisSchema>;
export type AnalysisResult = typeof analysisResultsTable.$inferSelect;
