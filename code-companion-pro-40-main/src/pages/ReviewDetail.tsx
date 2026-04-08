import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { QualityScore } from "@/components/QualityScore";
import { SeverityBadge, TypeIcon } from "@/components/SeverityBadge";
import { mockReviews, mockIssues } from "@/lib/mock-data";
import { ArrowLeft, ChevronDown, ChevronRight, FileCode, ThumbsUp, ThumbsDown, GitBranch } from "lucide-react";
import { useState } from "react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

export default function ReviewDetail() {
  const { reviewId } = useParams();
  const navigate = useNavigate();
  const review = mockReviews.find((r) => r.id === reviewId);
  const issues = mockIssues.filter((i) => i.reviewId === reviewId);

  const [expandedIssues, setExpandedIssues] = useState<Set<string>>(new Set());

  if (!review) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">Review not found.</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate("/dashboard/reviews")}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Reviews
        </Button>
      </div>
    );
  }

  const toggleIssue = (id: string) => {
    setExpandedIssues((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  // Group issues by file
  const issuesByFile = issues.reduce<Record<string, typeof issues>>((acc, issue) => {
    (acc[issue.filePath] ??= []).push(issue);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={() => navigate("/dashboard/reviews")} className="gap-2 text-muted-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to Reviews
      </Button>

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="min-w-0">
                <h1 className="font-heading text-xl font-bold text-foreground">{review.prTitle}</h1>
                <div className="flex items-center gap-3 mt-2 text-sm text-muted-foreground">
                  <span>{review.repoName} #{review.prNumber}</span>
                  <span>·</span>
                  <span>by {review.prAuthor}</span>
                  <span>·</span>
                  <div className="flex items-center gap-1">
                    <GitBranch className="h-3.5 w-3.5" />
                    <span>{review.branch} → {review.baseBranch}</span>
                  </div>
                </div>
              </div>
              <QualityScore score={review.qualityScore} size={64} />
            </div>

            {/* Summary panel */}
            <div className="mt-6 grid grid-cols-3 gap-4">
              <div className="rounded-lg bg-severity-critical/5 border border-severity-critical/10 p-3 text-center">
                <p className="text-2xl font-bold text-severity-critical">{review.criticalCount}</p>
                <p className="text-xs text-muted-foreground">Critical</p>
              </div>
              <div className="rounded-lg bg-severity-warning/5 border border-severity-warning/10 p-3 text-center">
                <p className="text-2xl font-bold text-severity-warning">{review.warningCount}</p>
                <p className="text-xs text-muted-foreground">Warnings</p>
              </div>
              <div className="rounded-lg bg-severity-info/5 border border-severity-info/10 p-3 text-center">
                <p className="text-2xl font-bold text-severity-info">{review.infoCount}</p>
                <p className="text-xs text-muted-foreground">Suggestions</p>
              </div>
            </div>

            {review.summary && (
              <p className="mt-4 text-sm text-muted-foreground leading-relaxed">{review.summary}</p>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Issues by file */}
      {Object.entries(issuesByFile).map(([filePath, fileIssues]) => (
        <motion.div key={filePath} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-mono">
                <FileCode className="h-4 w-4 text-muted-foreground" />
                {filePath}
                <span className="ml-auto text-xs text-muted-foreground font-body">{fileIssues.length} issue{fileIssues.length > 1 ? "s" : ""}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {fileIssues.map((issue) => (
                <Collapsible key={issue.id} open={expandedIssues.has(issue.id)} onOpenChange={() => toggleIssue(issue.id)}>
                  <CollapsibleTrigger className="w-full">
                    <div className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors text-left">
                      {expandedIssues.has(issue.id) ? (
                        <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                      )}
                      <TypeIcon type={issue.type} className="shrink-0" />
                      <SeverityBadge severity={issue.severity} />
                      <span className="text-sm font-medium text-foreground truncate">{issue.title}</span>
                      <span className="ml-auto text-xs text-muted-foreground font-mono shrink-0">L{issue.lineNumber}</span>
                    </div>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <AnimatePresence>
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                        className="ml-11 mr-3 mb-2 mt-1 p-4 rounded-lg bg-muted/30 border border-border space-y-3">
                        <div>
                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Explanation</p>
                          <p className="text-sm text-foreground leading-relaxed">{issue.explanation}</p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Suggested Fix</p>
                          <p className="text-sm text-foreground leading-relaxed">{issue.suggestion}</p>
                        </div>
                        <div className="flex items-center justify-between pt-2">
                          <span className="text-xs text-muted-foreground">Confidence: {issue.confidence}%</span>
                          <div className="flex items-center gap-2">
                            <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs">
                              <ThumbsUp className="h-3 w-3" /> Helpful
                            </Button>
                            <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs">
                              <ThumbsDown className="h-3 w-3" /> Not Helpful
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  </CollapsibleContent>
                </Collapsible>
              ))}
            </CardContent>
          </Card>
        </motion.div>
      ))}

      {issues.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">No issues found for this review.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
