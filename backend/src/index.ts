import express, { Request, Response } from "express";
import dotenv from "dotenv";
import * as db from "./db.js";
import { apiKeyAuth } from "./middleware.js";
import { handleGitHubWebhook, verifyGitHubSignature } from "./webhook.js";
import { startAnalysisProcessor, retryAnalysis } from "./analysis.js";

dotenv.config();

const app = express();
const PORT = parseInt(process.env.PORT || "3001", 10);
const GITHUB_WEBHOOK_SECRET = process.env.GITHUB_WEBHOOK_SECRET;

// Middleware
app.use(express.json());

// Initialize database
db.initializeDatabase();
console.log("Database initialized");

// Start analysis processor
startAnalysisProcessor();
console.log("Analysis processor started");

// GitHub Webhook (no auth needed, but signature validated)
app.post("/api/webhook/github", (req: Request, res: Response) => {
  if (!GITHUB_WEBHOOK_SECRET) {
    console.error("GITHUB_WEBHOOK_SECRET not set");
    res.status(500).json({ error: "Webhook not configured" });
    return;
  }

  if (!verifyGitHubSignature(req, GITHUB_WEBHOOK_SECRET)) {
    console.warn("Invalid GitHub webhook signature");
    res.status(401).json({ error: "Invalid signature" });
    return;
  }

  handleGitHubWebhook(req, res);
});

// All other routes require API key auth
app.use(apiKeyAuth);

// ============ REPOSITORIES ============

// GET /api/repositories
app.get("/api/repositories", (_req: Request, res: Response) => {
  const repositories = db.getRepositories();
  res.json(repositories);
});

// POST /api/repositories
app.post("/api/repositories", (req: Request, res: Response) => {
  const { fullName, language } = req.body;

  if (!fullName || !language) {
    res.status(400).json({ error: "Missing fullName or language" });
    return;
  }

  // Check if already exists
  const existing = db.getDatabase()
    .prepare("SELECT * FROM repositories WHERE fullName = ?")
    .get(fullName);

  if (existing) {
    res.status(409).json({ error: "Repository already exists" });
    return;
  }

  const id = fullName; // Use fullName as ID for simplicity
  const name = fullName.split("/")[1] || fullName;
  const repository = db.createRepository(id, name, fullName, language);

  res.status(201).json(repository);
});

// PATCH /api/repositories/:id
app.patch("/api/repositories/:id", (req: Request, res: Response) => {
  const { id } = req.params;
  const { enabled } = req.body;

  if (typeof enabled !== "boolean") {
    res.status(400).json({ error: "enabled must be boolean" });
    return;
  }

  const repository = db.updateRepository(id, enabled);
  if (!repository) {
    res.status(404).json({ error: "Repository not found" });
    return;
  }

  res.json(repository);
});

// DELETE /api/repositories/:id
app.delete("/api/repositories/:id", (req: Request, res: Response) => {
  const { id } = req.params;

  if (!db.deleteRepository(id)) {
    res.status(404).json({ error: "Repository not found" });
    return;
  }

  res.json({ success: true });
});

// ============ REVIEWS ============

// GET /api/reviews
app.get("/api/reviews", (req: Request, res: Response) => {
  const { repositoryId } = req.query;

  const reviews = db.getPRReviews(
    repositoryId ? (repositoryId as string) : undefined
  );
  res.json(reviews);
});

// GET /api/reviews/:reviewId
app.get("/api/reviews/:reviewId", (req: Request, res: Response) => {
  const { reviewId } = req.params;

  const review = db.getPRReview(reviewId);
  if (!review) {
    res.status(404).json({ error: "Review not found" });
    return;
  }

  res.json(review);
});

// POST /api/reviews/:reviewId/retry
app.post("/api/reviews/:reviewId/retry", async (req: Request, res: Response) => {
  const { reviewId } = req.params;

  const review = db.getPRReview(reviewId);
  if (!review) {
    res.status(404).json({ error: "Review not found" });
    return;
  }

  try {
    await retryAnalysis(reviewId);
    res.json({ success: true });
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : "Unknown error";
    console.error("Error retrying analysis:", errorMsg);
    res.status(500).json({ error: errorMsg });
  }
});

// ============ ISSUES ============

// GET /api/reviews/:reviewId/issues
app.get("/api/reviews/:reviewId/issues", (req: Request, res: Response) => {
  const { reviewId } = req.params;

  // Verify review exists
  const review = db.getPRReview(reviewId);
  if (!review) {
    res.status(404).json({ error: "Review not found" });
    return;
  }

  const issues = db.getIssuesByReview(reviewId);
  res.json(issues);
});

// PATCH /api/issues/:issueId/dismiss
app.patch("/api/issues/:issueId/dismiss", (req: Request, res: Response) => {
  const { issueId } = req.params;

  const issue = db.getIssue(issueId);
  if (!issue) {
    res.status(404).json({ error: "Issue not found" });
    return;
  }

  // Toggle dismissed state
  const updated = db.updateIssueDismissed(issueId, !issue.dismissed);
  if (!updated) {
    res.status(500).json({ error: "Failed to update issue" });
    return;
  }

  res.json(updated);
});

// POST /api/issues/:issueId/feedback
app.post("/api/issues/:issueId/feedback", (req: Request, res: Response) => {
  const { issueId } = req.params;
  const { helpful } = req.body;

  const issue = db.getIssue(issueId);
  if (!issue) {
    res.status(404).json({ error: "Issue not found" });
    return;
  }

  if (typeof helpful !== "boolean") {
    res.status(400).json({ error: "helpful must be boolean" });
    return;
  }

  // For now, just accept the feedback (could be logged for ML training)
  console.log(
    `Feedback for issue ${issueId}: helpful=${helpful}`
  );

  res.json({ success: true });
});

// ============ STATS ============

// GET /api/stats
app.get("/api/stats", (_req: Request, res: Response) => {
  const stats = db.getStats();
  res.json(stats);
});

// ============ SETTINGS ============

// GET /api/settings
app.get("/api/settings", (_req: Request, res: Response) => {
  const settings = db.getSettings();
  res.json(settings);
});

// PUT /api/settings
app.put("/api/settings", (req: Request, res: Response) => {
  const {
    bugs,
    security,
    smells,
    architecture,
    confidenceThreshold,
    customRules,
  } = req.body;

  // Validate inputs
  if (
    typeof bugs !== "undefined" &&
    typeof bugs !== "boolean"
  ) {
    res.status(400).json({ error: "bugs must be boolean" });
    return;
  }

  if (
    typeof security !== "undefined" &&
    typeof security !== "boolean"
  ) {
    res.status(400).json({ error: "security must be boolean" });
    return;
  }

  if (
    typeof smells !== "undefined" &&
    typeof smells !== "boolean"
  ) {
    res.status(400).json({ error: "smells must be boolean" });
    return;
  }

  if (
    typeof architecture !== "undefined" &&
    typeof architecture !== "boolean"
  ) {
    res.status(400).json({ error: "architecture must be boolean" });
    return;
  }

  if (
    typeof confidenceThreshold !== "undefined" &&
    (typeof confidenceThreshold !== "number" ||
      confidenceThreshold < 0 ||
      confidenceThreshold > 100)
  ) {
    res
      .status(400)
      .json({
        error: "confidenceThreshold must be number between 0 and 100",
      });
    return;
  }

  if (
    typeof customRules !== "undefined" &&
    typeof customRules !== "string"
  ) {
    res.status(400).json({ error: "customRules must be string (JSON)" });
    return;
  }

  const updates: Record<string, boolean | number | string> = {};
  if (typeof bugs !== "undefined") updates.bugs = bugs;
  if (typeof security !== "undefined") updates.security = security;
  if (typeof smells !== "undefined") updates.smells = smells;
  if (typeof architecture !== "undefined")
    updates.architecture = architecture;
  if (typeof confidenceThreshold !== "undefined")
    updates.confidenceThreshold = confidenceThreshold;
  if (typeof customRules !== "undefined")
    updates.customRules = customRules;

  const updated = db.updateSettings(updates as any);
  res.json(updated);
});

// ============ ERROR HANDLING ============

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: "Not found" });
});

// ============ START SERVER ============

app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
  console.log(`📝 Webhook endpoint: POST http://localhost:${PORT}/api/webhook/github`);
  console.log(`🔑 All other endpoints require x-api-key header`);
});
