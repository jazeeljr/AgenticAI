// Repository type
export interface Repository {
  id: string;
  name: string;
  fullName: string; // e.g. "acme/frontend-app"
  enabled: boolean;
  lastReviewDate: string | null; // ISO 8601
  issueCount: number;
  language: string;
}

// PR Review type
export interface PRReview {
  id: string;
  repositoryId: string;
  repoName: string;
  prNumber: number;
  prTitle: string;
  prAuthor: string;
  prAuthorAvatar: string;
  branch: string;
  baseBranch: string;
  status: "analyzing" | "completed" | "failed";
  qualityScore: number; // 0-10
  summary: string;
  criticalCount: number;
  warningCount: number;
  infoCount: number;
  createdAt: string; // ISO 8601
}

// Issue type
export interface Issue {
  id: string;
  reviewId: string;
  filePath: string;
  lineNumber: number;
  type: "bug" | "security" | "smell" | "architecture";
  severity: "critical" | "warning" | "info";
  title: string;
  explanation: string;
  suggestion: string;
  confidence: number; // 0-100
  dismissed: boolean;
}

// Stats type
export interface Stats {
  totalPRsReviewed: number;
  issuesFound: number;
  issuesResolved: number;
  avgQualityScore: number;
}

// Analysis Settings type
export interface AnalysisSettings {
  bugs: boolean;
  security: boolean;
  smells: boolean;
  architecture: boolean;
  confidenceThreshold: number; // 0-100
  customRules: string; // JSON string
}

// Claude analysis response
export interface ClaudeAnalysisResult {
  issues: Array<{
    filePath: string;
    lineNumber: number;
    type: "bug" | "security" | "smell" | "architecture";
    severity: "critical" | "warning" | "info";
    title: string;
    explanation: string;
    suggestion: string;
    confidence: number;
  }>;
  summary: string;
  qualityScore: number;
}

// GitHub PR data
export interface GitHubPRData {
  owner: string;
  repo: string;
  prNumber: number;
  prTitle: string;
  prAuthor: string;
  prAuthorAvatar: string;
  branch: string;
  baseBranch: string;
}

// GitHub file diff
export interface GitHubFileDiff {
  filename: string;
  patch?: string;
  additions: number;
  deletions: number;
  changes: number;
  status: string;
}
