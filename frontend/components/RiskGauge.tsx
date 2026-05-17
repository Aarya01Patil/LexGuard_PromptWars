import { cn } from "@/lib/utils";

function band(score: number): { color: string; label: string } {
  if (score >= 81) return { color: "text-severity-critical", label: "Critical" };
  if (score >= 56) return { color: "text-severity-high", label: "High" };
  if (score >= 31) return { color: "text-severity-medium", label: "Medium" };
  return { color: "text-severity-low", label: "Low" };
}

export function RiskGauge({ score, isCalculating }: { score: number; isCalculating?: boolean }) {
  const clamped = Math.max(0, Math.min(100, score));
  const { color, label } = band(clamped);
  const dash = isCalculating ? 0 : (clamped / 100) * 220;

  return (
    <div className="flex items-center gap-5">
      <div className="relative h-24 w-24">
        <svg viewBox="0 0 90 90" className="h-full w-full -rotate-90">
          <circle
            cx="45"
            cy="45"
            r="35"
            stroke="currentColor"
            strokeWidth="8"
            fill="none"
            className="text-ink-800"
          />
          <circle
            cx="45"
            cy="45"
            r="35"
            stroke="currentColor"
            strokeWidth="8"
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${dash} 220`}
            className={cn(
              "transition-all duration-700",
              isCalculating ? "text-ink-600" : color,
            )}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {isCalculating ? (
            <span className="text-xs text-ink-400 text-center leading-tight px-1">
              Calculating…
            </span>
          ) : (
            <>
              <span className={cn("text-2xl font-semibold tabular-nums", color)}>
                {Math.round(clamped)}
              </span>
              <span className="text-[10px] uppercase tracking-wider text-ink-500">/ 100</span>
            </>
          )}
        </div>
      </div>
      <div>
        <p className="text-xs uppercase tracking-wider text-ink-500">Overall risk</p>
        <p className={cn("text-lg font-semibold", isCalculating ? "text-ink-400" : color)}>
          {isCalculating ? "Calculating…" : label}
        </p>
      </div>
    </div>
  );
}
