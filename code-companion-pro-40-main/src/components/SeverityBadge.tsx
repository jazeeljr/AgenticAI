import { cn } from "@/lib/utils";
import { Bug, Shield, Code, Layers } from "lucide-react";

type Severity = "critical" | "warning" | "info";
type IssueType = "bug" | "security" | "smell" | "architecture";

const severityStyles: Record<Severity, string> = {
  critical: "bg-severity-critical/10 text-severity-critical border-severity-critical/20",
  warning: "bg-severity-warning/10 text-severity-warning border-severity-warning/20",
  info: "bg-severity-info/10 text-severity-info border-severity-info/20",
};

const typeIcons: Record<IssueType, typeof Bug> = {
  bug: Bug,
  security: Shield,
  smell: Code,
  architecture: Layers,
};

export function SeverityBadge({ severity, className }: { severity: Severity; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium capitalize", severityStyles[severity], className)}>
      {severity}
    </span>
  );
}

export function TypeIcon({ type, className }: { type: IssueType; className?: string }) {
  const Icon = typeIcons[type];
  return <Icon className={cn("h-4 w-4", className)} />;
}
