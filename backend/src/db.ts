import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import {
  Repository,
  PRReview,
  Issue,
  AnalysisSettings,
} from "./types.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let db: Database.Database;

export function initializeDatabase(): Database.Database {
  const dbPath = path.join(__dirname, "..", "data", "codereview.db");
  db = new Database(dbPath);

  // Enable foreign keys
  db.pragma("foreign_keys = ON");

  // Create tables
  createTables();

  return db;
}

export function getDatabase(): Database.Database {
  if (!db) {
    throw new Error("Database not initialized. Call initializeDatabase first.");
  }
  return db;
}

function createTables() {
  // Repositories table
  db.exec(`
    CREATE TABLE IF NOT EXISTS repositories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      fullName TEXT NOT NULL UNIQUE,
      enabled BOOLEAN NOT NULL DEFAULT 1,
      lastReviewDate TEXT,
      issueCount INTEGER NOT NULL DEFAULT 0,
      language TEXT NOT NULL,
      createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // PR Reviews table
  db.exec(`
    CREATE TABLE IF NOT EXISTS pr_reviews (
      id TEXT PRIMARY KEY,
      repositoryId TEXT NOT NULL,
      repoName TEXT NOT NULL,
      prNumber INTEGER NOT NULL,
      prTitle TEXT NOT NULL,
      prAuthor TEXT NOT NULL,
      prAuthorAvatar TEXT NOT NULL,
      branch TEXT NOT NULL,
      baseBranch TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'analyzing',
      qualityScore REAL DEFAULT 0,
      summary TEXT DEFAULT '',
      criticalCount INTEGER NOT NULL DEFAULT 0,
      warningCount INTEGER NOT NULL DEFAULT 0,
      infoCount INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (repositoryId) REFERENCES repositories(id)
    )
  `);

  // Issues table
  db.exec(`
    CREATE TABLE IF NOT EXISTS issues (
      id TEXT PRIMARY KEY,
      reviewId TEXT NOT NULL,
      filePath TEXT NOT NULL,
      lineNumber INTEGER NOT NULL,
      type TEXT NOT NULL,
      severity TEXT NOT NULL,
      title TEXT NOT NULL,
      explanation TEXT NOT NULL,
      suggestion TEXT NOT NULL,
      confidence INTEGER NOT NULL,
      dismissed BOOLEAN NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (reviewId) REFERENCES pr_reviews(id)
    )
  `);

  // Analysis Settings table
  db.exec(`
    CREATE TABLE IF NOT EXISTS analysis_settings (
      id TEXT PRIMARY KEY,
      bugs BOOLEAN NOT NULL DEFAULT 1,
      security BOOLEAN NOT NULL DEFAULT 1,
      smells BOOLEAN NOT NULL DEFAULT 1,
      architecture BOOLEAN NOT NULL DEFAULT 1,
      confidenceThreshold INTEGER NOT NULL DEFAULT 0,
      customRules TEXT DEFAULT '{}',
      updatedAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create default settings if not exists
  const existingSettings = db
    .prepare("SELECT * FROM analysis_settings LIMIT 1")
    .get();
  if (!existingSettings) {
    db.prepare(
      `INSERT INTO analysis_settings (id, bugs, security, smells, architecture, confidenceThreshold, customRules, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      "default",
      1,
      1,
      1,
      1,
      0,
      "{}",
      new Date().toISOString()
    );
  }

  // Analysis queue table (for background jobs)
  db.exec(`
    CREATE TABLE IF NOT EXISTS analysis_queue (
      id TEXT PRIMARY KEY,
      reviewId TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      retries INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      startedAt TEXT,
      completedAt TEXT,
      error TEXT,
      FOREIGN KEY (reviewId) REFERENCES pr_reviews(id)
    )
  `);
}

// Repository operations
export function createRepository(
  id: string,
  name: string,
  fullName: string,
  language: string
): Repository {
  const stmt = db.prepare(
    `INSERT INTO repositories (id, name, fullName, enabled, language)
     VALUES (?, ?, ?, ?, ?)`
  );
  stmt.run(id, name, fullName, true, language);

  return getRepository(id)!;
}

export function getRepository(id: string): Repository | null {
  const stmt = db.prepare("SELECT * FROM repositories WHERE id = ?");
  return (stmt.get(id) as Repository) || null;
}

export function getRepositories(): Repository[] {
  const stmt = db.prepare("SELECT * FROM repositories ORDER BY name");
  return stmt.all() as Repository[];
}

export function updateRepository(
  id: string,
  enabled: boolean
): Repository | null {
  const stmt = db.prepare("UPDATE repositories SET enabled = ? WHERE id = ?");
  stmt.run(enabled, id);
  return getRepository(id);
}

export function deleteRepository(id: string): boolean {
  const stmt = db.prepare("DELETE FROM repositories WHERE id = ?");
  const result = stmt.run(id);
  return result.changes > 0;
}

export function updateRepositoryLastReviewDate(
  id: string,
  lastReviewDate: string
): void {
  const stmt = db.prepare(
    "UPDATE repositories SET lastReviewDate = ? WHERE id = ?"
  );
  stmt.run(lastReviewDate, id);
}

export function updateRepositoryIssueCount(id: string, count: number): void {
  const stmt = db.prepare(
    "UPDATE repositories SET issueCount = ? WHERE id = ?"
  );
  stmt.run(count, id);
}

// PR Review operations
export function createPRReview(
  id: string,
  repositoryId: string,
  repoName: string,
  prNumber: number,
  prTitle: string,
  prAuthor: string,
  prAuthorAvatar: string,
  branch: string,
  baseBranch: string
): PRReview {
  const stmt = db.prepare(
    `INSERT INTO pr_reviews (id, repositoryId, repoName, prNumber, prTitle, prAuthor, prAuthorAvatar, branch, baseBranch, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  stmt.run(
    id,
    repositoryId,
    repoName,
    prNumber,
    prTitle,
    prAuthor,
    prAuthorAvatar,
    branch,
    baseBranch,
    new Date().toISOString()
  );

  return getPRReview(id)!;
}

export function getPRReview(id: string): PRReview | null {
  const stmt = db.prepare("SELECT * FROM pr_reviews WHERE id = ?");
  return (stmt.get(id) as PRReview) || null;
}

export function getPRReviews(repositoryId?: string): PRReview[] {
  let stmt;
  if (repositoryId) {
    stmt = db.prepare(
      "SELECT * FROM pr_reviews WHERE repositoryId = ? ORDER BY createdAt DESC"
    );
    return stmt.all(repositoryId) as PRReview[];
  } else {
    stmt = db.prepare(
      "SELECT * FROM pr_reviews ORDER BY createdAt DESC LIMIT 100"
    );
    return stmt.all() as PRReview[];
  }
}

export function updatePRReviewStatus(
  id: string,
  status: "analyzing" | "completed" | "failed"
): PRReview | null {
  const stmt = db.prepare("UPDATE pr_reviews SET status = ? WHERE id = ?");
  stmt.run(status, id);
  return getPRReview(id);
}

export function updatePRReviewAnalysis(
  id: string,
  qualityScore: number,
  summary: string,
  criticalCount: number,
  warningCount: number,
  infoCount: number
): PRReview | null {
  const stmt = db.prepare(
    `UPDATE pr_reviews 
     SET qualityScore = ?, summary = ?, criticalCount = ?, warningCount = ?, infoCount = ?, status = ?
     WHERE id = ?`
  );
  stmt.run(
    qualityScore,
    summary,
    criticalCount,
    warningCount,
    infoCount,
    "completed",
    id
  );
  return getPRReview(id);
}

// Issue operations
export function createIssue(
  id: string,
  reviewId: string,
  filePath: string,
  lineNumber: number,
  type: "bug" | "security" | "smell" | "architecture",
  severity: "critical" | "warning" | "info",
  title: string,
  explanation: string,
  suggestion: string,
  confidence: number
): Issue {
  const stmt = db.prepare(
    `INSERT INTO issues (id, reviewId, filePath, lineNumber, type, severity, title, explanation, suggestion, confidence)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  stmt.run(
    id,
    reviewId,
    filePath,
    lineNumber,
    type,
    severity,
    title,
    explanation,
    suggestion,
    confidence
  );

  return getIssue(id)!;
}

export function getIssue(id: string): Issue | null {
  const stmt = db.prepare("SELECT * FROM issues WHERE id = ?");
  return (stmt.get(id) as Issue) || null;
}

export function getIssuesByReview(reviewId: string): Issue[] {
  const stmt = db.prepare(
    "SELECT * FROM issues WHERE reviewId = ? ORDER BY lineNumber ASC"
  );
  return stmt.all(reviewId) as Issue[];
}

export function updateIssueDismissed(id: string, dismissed: boolean): Issue | null {
  const stmt = db.prepare(
    "UPDATE issues SET dismissed = ? WHERE id = ?"
  );
  stmt.run(dismissed, id);
  return getIssue(id);
}

// Analysis Settings operations
export function getSettings(): AnalysisSettings {
  const stmt = db.prepare("SELECT * FROM analysis_settings WHERE id = ?");
  const settings = stmt.get("default") as AnalysisSettings | undefined;

  if (!settings) {
    // Create default settings
    db.prepare(
      `INSERT INTO analysis_settings (id, bugs, security, smells, architecture, confidenceThreshold, customRules, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      "default",
      true,
      true,
      true,
      true,
      0,
      "{}",
      new Date().toISOString()
    );
    return getSettings();
  }

  return settings;
}

export function updateSettings(settings: Partial<AnalysisSettings>): AnalysisSettings {
  const updates: string[] = [];
  const values: unknown[] = [];

  if (settings.bugs !== undefined) {
    updates.push("bugs = ?");
    values.push(settings.bugs ? 1 : 0);
  }
  if (settings.security !== undefined) {
    updates.push("security = ?");
    values.push(settings.security ? 1 : 0);
  }
  if (settings.smells !== undefined) {
    updates.push("smells = ?");
    values.push(settings.smells ? 1 : 0);
  }
  if (settings.architecture !== undefined) {
    updates.push("architecture = ?");
    values.push(settings.architecture ? 1 : 0);
  }
  if (settings.confidenceThreshold !== undefined) {
    updates.push("confidenceThreshold = ?");
    values.push(settings.confidenceThreshold);
  }
  if (settings.customRules !== undefined) {
    updates.push("customRules = ?");
    values.push(settings.customRules);
  }

  updates.push("updatedAt = ?");
  values.push(new Date().toISOString());
  values.push("default");

  if (updates.length > 1) {
    const stmt = db.prepare(
      `UPDATE analysis_settings SET ${updates.join(", ")} WHERE id = ?`
    );
    stmt.run(...values);
  }

  return getSettings();
}

// Stats operations
export function getStats() {
  const totalReviews = (
    db.prepare("SELECT COUNT(*) as count FROM pr_reviews").get() as { count: number }
  ).count;

  const issues = db
    .prepare("SELECT COUNT(*) as count FROM issues WHERE dismissed = 0")
    .get() as { count: number };

  const resolved = db
    .prepare("SELECT COUNT(*) as count FROM issues WHERE dismissed = 1")
    .get() as { count: number };

  const avgQuality =
    totalReviews > 0
      ? (
          db.prepare(
            "SELECT AVG(qualityScore) as avg FROM pr_reviews WHERE status = 'completed'"
          ).get() as { avg: number | null }
        ).avg || 0
      : 0;

  return {
    totalPRsReviewed: totalReviews,
    issuesFound: issues.count,
    issuesResolved: resolved.count,
    avgQualityScore: Math.round(avgQuality * 10) / 10,
  };
}

// Analysis queue operations
export function enqueueAnalysis(reviewId: string): void {
  const id = `queue_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const stmt = db.prepare(
    `INSERT INTO analysis_queue (id, reviewId, status, createdAt)
     VALUES (?, ?, ?, ?)`
  );
  stmt.run(id, reviewId, "pending", new Date().toISOString());
}

export function getQueuedAnalyses(): Array<{ id: string; reviewId: string }> {
  const stmt = db.prepare(
    "SELECT id, reviewId FROM analysis_queue WHERE status = 'pending' ORDER BY createdAt ASC LIMIT 10"
  );
  return stmt.all() as Array<{ id: string; reviewId: string }>;
}

export function updateQueueItemStatus(
  id: string,
  status: string,
  error?: string
): void {
  const stmt = db.prepare(
    status === "completed"
      ? `UPDATE analysis_queue SET status = ?, completedAt = ? WHERE id = ?`
      : `UPDATE analysis_queue SET status = ?, error = ?, retries = retries + 1 WHERE id = ?`
  );

  if (status === "completed") {
    stmt.run(status, new Date().toISOString(), id);
  } else {
    stmt.run(status, error || null, id);
  }
}
