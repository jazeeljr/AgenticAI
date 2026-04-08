import { motion } from "framer-motion";
import { GitPullRequest, Bug, CheckCircle, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { mockStats, mockReviews } from "@/lib/mock-data";
import { QualityScore } from "@/components/QualityScore";
import { SeverityBadge } from "@/components/SeverityBadge";
import { useNavigate } from "react-router-dom";

const statCards = [
  { label: "PRs Reviewed", value: mockStats.totalPRsReviewed, icon: GitPullRequest, color: "text-primary" },
  { label: "Issues Found", value: mockStats.issuesFound, icon: Bug, color: "text-severity-warning" },
  { label: "Issues Resolved", value: mockStats.issuesResolved, icon: CheckCircle, color: "text-severity-success" },
  { label: "Avg Score", value: mockStats.avgQualityScore.toFixed(1), icon: TrendingUp, color: "text-primary" },
];

export default function DashboardOverview() {
  const navigate = useNavigate();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Overview of your code review activity.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{s.label}</p>
                    <p className="text-2xl font-bold text-foreground mt-1">{s.value}</p>
                  </div>
                  <s.icon className={`h-8 w-8 ${s.color} opacity-60`} />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-lg">Recent Reviews</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {mockReviews.slice(0, 5).map((review) => (
              <div key={review.id}
                onClick={() => navigate(`/dashboard/reviews/${review.id}`)}
                className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/50 cursor-pointer transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  {review.status === "completed" ? (
                    <QualityScore score={review.qualityScore} size={40} />
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                      <div className="h-3 w-3 rounded-full bg-severity-warning animate-pulse" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-foreground truncate">{review.prTitle}</p>
                    <p className="text-xs text-muted-foreground">{review.repoName} #{review.prNumber} · {review.prAuthor}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {review.criticalCount > 0 && <SeverityBadge severity="critical" />}
                  {review.warningCount > 0 && <SeverityBadge severity="warning" />}
                  {review.infoCount > 0 && <SeverityBadge severity="info" />}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
