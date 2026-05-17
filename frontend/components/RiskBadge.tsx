import { cn } from "@/lib/utils";
import type { Severity } from "@/lib/types";

const STYLES: Record<Severity, string> = {
  low: "bg-severity-low/15 text-severity-low ring-1 ring-severity-low/30",
  medium: "bg-severity-medium/15 text-severity-medium ring-1 ring-severity-medium/30",
  high: "bg-severity-high/15 text-severity-high ring-1 ring-severity-high/30",
  critical: "bg-severity-critical/15 text-severity-critical ring-1 ring-severity-critical/30",
};

const LABEL: Record<Severity, string> = {
  low: "Low risk",
  medium: "Medium risk",
  high: "High risk",
  critical: "Critical",
};

export function RiskBadge({ severity, className }: { severity: Severity; className?: string }) {
  return <span className={cn("pill", STYLES[severity], className)}>{LABEL[severity]}</span>;
}
