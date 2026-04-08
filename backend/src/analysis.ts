import { v4 as uuidv4 } from "uuid";
import * as db from "./db.js";
import {
  fetchPRDiff,
  fetchPRDetails,
} from "./github.js";
import { analyzeFileDiff, chunkFilesForAnalysis } from "./analyzer.js";

const BATCH_SIZE = 5; // Process up to 5 files per Claude call
let isProcessing = false;

export async function startAnalysisProcessor() {
  // Start background processing loop
  setInterval(processQueuedAnalyses, 5000); // Check every 5 seconds
}

export async function processQueuedAnalyses() {
  if (isProcessing) return;

  isProcessing = true;

  try {
    const queued = db.getQueuedAnalyses();

    for (const item of queued) {
      const review = db.getPRReview(item.reviewId);
      if (!review) {
        db.updateQueueItemStatus(item.id, "failed", "Review not found");
        continue;
      }

      const repo = db.getRepository(review.repositoryId);
      if (!repo) {
        db.updateQueueItemStatus(item.id, "failed", "Repository not found");
        continue;
      }

      try {
        await analyzeReview(
          review.id,
          repo.fullName,
          review.prNumber,
          item.id
        );
        db.updateQueueItemStatus(item.id, "completed");
      } catch (error) {
        const errorMsg =
          error instanceof Error ? error.message : "Unknown error";
        console.error(
          `Failed to analyze review ${review.id}:`,
          errorMsg
        );
        db.updateQueueItemStatus(item.id, "failed", errorMsg);

        // Mark review as failed if we've retried too many times
        const retries = (
          db.getDatabase()
            .prepare("SELECT retries FROM analysis_queue WHERE id = ?")
            .get(item.id) as { retries: number }
        ).retries;

        if (retries >= 3) {
          db.updatePRReviewStatus(review.id, "failed");
        }
      }
    }
  } finally {
    isProcessing = false;
  }
}

export async function analyzeReview(
  reviewId: string,
  fullName: string,
  prNumber: number,
  queueItemId: string
) {
  const review = db.getPRReview(reviewId);
  if (!review) throw new Error("Review not found");

  // Update status to analyzing
  db.updatePRReviewStatus(reviewId, "analyzing");

  const githubToken = process.env.GITHUB_TOKEN;
  if (!githubToken) throw new Error("GITHUB_TOKEN not set");

  // Parse owner/repo from fullName (e.g., "acme/frontend-app")
  const [owner, repo] = fullName.split("/");
  if (!owner || !repo) {
    throw new Error(`Invalid repository name: ${fullName}`);
  }

  // Fetch the PR diff from GitHub
  const files = await fetchPRDiff(owner, repo, prNumber, githubToken);

  // Discard large binary files
  const textFiles = files.filter(
    (f) => f.patch && !f.filename.match(/\.(jpg|png|gif|woff|ttf|ico|pdf)$/i)
  );

  if (textFiles.length === 0) {
    // No files to analyze
    db.updatePRReviewAnalysis(
      reviewId,
      10.0,
      "No text files to review (all binary or similar).",
      0,
      0,
      0
    );
    return;
  }

  const settings = db.getSettings();

  // Chunk files into batches
  const chunks = chunkFilesForAnalysis(textFiles);

  // Aggregate all issues from all chunks
  let allIssues: Array<{
    filePath: string;
    lineNumber: number;
    type: "bug" | "security" | "smell" | "architecture";
    severity: "critical" | "warning" | "info";
    title: string;
    explanation: string;
    suggestion: string;
    confidence: number;
  }> = [];
  let summaries: string[] = [];
  let scores: number[] = [];

  // Process each chunk
  for (const chunk of chunks) {
    // Analyze all files in this chunk in parallel
    const chunkResults = await Promise.all(
      chunk.map((file) => analyzeFileDiff(file, settings))
    );

    // Aggregate results
    for (const result of chunkResults) {
      allIssues = allIssues.concat(result.issues);
      if (result.summary) summaries.push(result.summary);
      if (result.qualityScore) scores.push(result.qualityScore);
    }
  }

  // Create Issue records in DB
  const criticalIssues: typeof allIssues = [];
  const warningIssues: typeof allIssues = [];
  const infoIssues: typeof allIssues = [];

  for (const issue of allIssues) {
    const issueId = `issue_${uuidv4()}`;
    db.createIssue(
      issueId,
      reviewId,
      issue.filePath,
      issue.lineNumber,
      issue.type,
      issue.severity,
      issue.title,
      issue.explanation,
      issue.suggestion,
      issue.confidence
    );

    if (issue.severity === "critical") {
      criticalIssues.push(issue);
    } else if (issue.severity === "warning") {
      warningIssues.push(issue);
    } else {
      infoIssues.push(issue);
    }
  }

  // Calculate average quality score
  const avgScore =
    scores.length > 0
      ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) /
        10
      : 8.0;

  // Combine summaries
  const combinedSummary =
    summaries.join(" ") ||
    "Code review completed. No issues found.";

  // Update review with results
  db.updatePRReviewAnalysis(
    reviewId,
    avgScore,
    combinedSummary,
    criticalIssues.length,
    warningIssues.length,
    infoIssues.length
  );

  // Update repository metadata
  const repo_ = db.getRepository(review.repositoryId);
  if (repo_) {
    db.updateRepositoryLastReviewDate(
      review.repositoryId,
      new Date().toISOString()
    );
    db.updateRepositoryIssueCount(review.repositoryId, allIssues.length);
  }
}

// Manual retry trigger
export async function retryAnalysis(reviewId: string) {
  const review = db.getPRReview(reviewId);
  if (!review) throw new Error("Review not found");

  const repo = db.getRepository(review.repositoryId);
  if (!repo) throw new Error("Repository not found");

  // Queue the analysis
  db.enqueueAnalysis(reviewId);

  // Process immediately
  await processQueuedAnalyses();
}
