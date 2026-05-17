import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

import type { Severity } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRisk(score: number): string {
  return `${Math.round(score)}/100`;
}

export function severityColor(severity: Severity): string {
  switch (severity) {
    case "low":
      return "bg-severity-low/15 text-severity-low ring-1 ring-severity-low/30";
    case "medium":
      return "bg-severity-medium/15 text-severity-medium ring-1 ring-severity-medium/30";
    case "high":
      return "bg-severity-high/15 text-severity-high ring-1 ring-severity-high/30";
    case "critical":
      return "bg-severity-critical/15 text-severity-critical ring-1 ring-severity-critical/30";
  }
}
