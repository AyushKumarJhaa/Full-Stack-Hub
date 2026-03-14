import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatScore(score: number | undefined | null): string {
  if (score === undefined || score === null) return "N/A";
  return score.toString();
}

export function getScoreColor(score: number): string {
  if (score >= 80) return "text-success";
  if (score >= 60) return "text-warning";
  return "text-destructive";
}

export function getSeverityColor(severity: string): string {
  switch (severity.toLowerCase()) {
    case 'critical': return "bg-destructive/10 text-destructive border-destructive/20";
    case 'high': return "bg-orange-500/10 text-orange-500 border-orange-500/20";
    case 'medium': return "bg-warning/10 text-warning border-warning/20";
    case 'low': return "bg-blue-500/10 text-blue-500 border-blue-500/20";
    default: return "bg-muted text-muted-foreground border-border";
  }
}
