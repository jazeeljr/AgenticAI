import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { QualityScore } from "@/components/QualityScore";
import { SeverityBadge } from "@/components/SeverityBadge";
import { mockReviews } from "@/lib/mock-data";
import { useNavigate } from "react-router-dom";
import { GitPullRequest } from "lucide-react";

export default function Reviews() {
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-foreground">PR Reviews</h1>
        <p className="text-muted-foreground mt-1">All analyzed pull requests.</p>
      </div>

      <div className="grid gap-4">
        {mockReviews.map((review, i) => (
          <motion.div key={review.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card
              className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => navigate(`/dashboard/reviews/${review.id}`)}
            >
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 min-w-0">
                    {review.status === "completed" ? (
                      <QualityScore score={review.qualityScore} size={48} />
                    ) : (
                      <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center shrink-0">
                        <div className="h-3 w-3 rounded-full bg-severity-warning animate-pulse" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <GitPullRequest className="h-4 w-4 text-muted-foreground shrink-0" />
                        <p className="font-medium text-foreground truncate">{review.prTitle}</p>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        {review.repoName} #{review.prNumber} · by {review.prAuthor} · {review.branch} → {review.baseBranch}
                      </p>
                      {review.summary && (
                        <p className="text-sm text-muted-foreground mt-2 line-clamp-1">{review.summary}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 ml-4">
                    {review.criticalCount > 0 && (
                      <span className="text-xs font-medium text-severity-critical">{review.criticalCount} critical</span>
                    )}
                    {review.warningCount > 0 && (
                      <span className="text-xs font-medium text-severity-warning">{review.warningCount} warnings</span>
                    )}
                    {review.infoCount > 0 && (
                      <span className="text-xs font-medium text-severity-info">{review.infoCount} info</span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
