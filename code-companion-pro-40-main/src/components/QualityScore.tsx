import { cn } from "@/lib/utils";

function getScoreColor(score: number): string {
  if (score >= 8) return "text-severity-success";
  if (score >= 6) return "text-severity-warning";
  return "text-severity-critical";
}

function getTrackColor(score: number): string {
  if (score >= 8) return "stroke-severity-success";
  if (score >= 6) return "stroke-severity-warning";
  return "stroke-severity-critical";
}

export function QualityScore({ score, size = 48, className }: { score: number; size?: number; className?: string }) {
  const radius = (size - 6) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = (score / 10) * circumference;

  return (
    <div className={cn("relative inline-flex items-center justify-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={3} className="stroke-muted" />
        <circle
          cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={3}
          strokeDasharray={circumference} strokeDashoffset={circumference - progress}
          strokeLinecap="round"
          className={cn(getTrackColor(score), "transition-all duration-700")}
        />
      </svg>
      <span className={cn("absolute text-sm font-semibold", getScoreColor(score))}>
        {score.toFixed(1)}
      </span>
    </div>
  );
}
