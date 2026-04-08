export interface Repository {
  id: string;
  name: string;
  fullName: string;
  enabled: boolean;
  lastReviewDate: string | null;
  issueCount: number;
  language: string;
}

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
  qualityScore: number;
  summary: string;
  criticalCount: number;
  warningCount: number;
  infoCount: number;
  createdAt: string;
}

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
  confidence: number;
  dismissed: boolean;
}

export const mockRepositories: Repository[] = [
  { id: "1", name: "frontend-app", fullName: "acme/frontend-app", enabled: true, lastReviewDate: "2024-01-15T10:30:00Z", issueCount: 12, language: "TypeScript" },
  { id: "2", name: "api-service", fullName: "acme/api-service", enabled: true, lastReviewDate: "2024-01-14T14:20:00Z", issueCount: 5, language: "Python" },
  { id: "3", name: "mobile-sdk", fullName: "acme/mobile-sdk", enabled: false, lastReviewDate: "2024-01-10T09:00:00Z", issueCount: 0, language: "Swift" },
  { id: "4", name: "data-pipeline", fullName: "acme/data-pipeline", enabled: true, lastReviewDate: null, issueCount: 8, language: "Go" },
  { id: "5", name: "design-system", fullName: "acme/design-system", enabled: false, lastReviewDate: "2024-01-12T16:45:00Z", issueCount: 3, language: "TypeScript" },
];

export const mockReviews: PRReview[] = [
  {
    id: "r1", repositoryId: "1", repoName: "acme/frontend-app", prNumber: 142,
    prTitle: "feat: Add user onboarding flow with step wizard", prAuthor: "sarahdev",
    prAuthorAvatar: "", branch: "feat/onboarding", baseBranch: "main",
    status: "completed", qualityScore: 7.2,
    summary: "Generally well-structured code with good component separation. Found potential XSS vulnerability in user input handling and some performance concerns with unnecessary re-renders.",
    criticalCount: 1, warningCount: 3, infoCount: 5, createdAt: "2024-01-15T10:30:00Z",
  },
  {
    id: "r2", repositoryId: "1", repoName: "acme/frontend-app", prNumber: 141,
    prTitle: "fix: Resolve race condition in auth token refresh", prAuthor: "mikecode",
    prAuthorAvatar: "", branch: "fix/auth-race", baseBranch: "main",
    status: "completed", qualityScore: 8.5,
    summary: "Clean fix for the race condition. Good use of mutex pattern. Minor naming convention inconsistencies.",
    criticalCount: 0, warningCount: 1, infoCount: 2, createdAt: "2024-01-14T15:00:00Z",
  },
  {
    id: "r3", repositoryId: "2", repoName: "acme/api-service", prNumber: 89,
    prTitle: "feat: Implement rate limiting middleware", prAuthor: "alexrust",
    prAuthorAvatar: "", branch: "feat/rate-limit", baseBranch: "main",
    status: "analyzing", qualityScore: 0, summary: "",
    criticalCount: 0, warningCount: 0, infoCount: 0, createdAt: "2024-01-15T11:00:00Z",
  },
  {
    id: "r4", repositoryId: "2", repoName: "acme/api-service", prNumber: 88,
    prTitle: "refactor: Extract database connection pooling", prAuthor: "sarahdev",
    prAuthorAvatar: "", branch: "refactor/db-pool", baseBranch: "main",
    status: "completed", qualityScore: 9.1,
    summary: "Excellent refactoring with proper connection lifecycle management. Well-tested edge cases.",
    criticalCount: 0, warningCount: 0, infoCount: 3, createdAt: "2024-01-13T09:20:00Z",
  },
  {
    id: "r5", repositoryId: "4", repoName: "acme/data-pipeline", prNumber: 56,
    prTitle: "feat: Add Kafka consumer for event streaming", prAuthor: "mikecode",
    prAuthorAvatar: "", branch: "feat/kafka", baseBranch: "develop",
    status: "completed", qualityScore: 5.8,
    summary: "Functional implementation but missing error handling for consumer group rebalancing. Hardcoded credentials detected.",
    criticalCount: 2, warningCount: 4, infoCount: 1, createdAt: "2024-01-14T14:20:00Z",
  },
];

export const mockIssues: Issue[] = [
  {
    id: "i1", reviewId: "r1", filePath: "src/components/Onboarding/StepWizard.tsx", lineNumber: 45,
    type: "security", severity: "critical",
    title: "XSS vulnerability via dangerouslySetInnerHTML",
    explanation: "User-provided content is rendered using dangerouslySetInnerHTML without sanitization. An attacker could inject malicious scripts through the onboarding form fields.",
    suggestion: "Use a sanitization library like DOMPurify before rendering user content, or use React's built-in escaping by rendering content as text nodes instead.",
    confidence: 95, dismissed: false,
  },
  {
    id: "i2", reviewId: "r1", filePath: "src/components/Onboarding/StepWizard.tsx", lineNumber: 78,
    type: "bug", severity: "warning",
    title: "Potential state update on unmounted component",
    explanation: "The async callback in useEffect doesn't check if the component is still mounted before calling setState, which can cause memory leaks and React warnings.",
    suggestion: "Add an AbortController or a mounted ref to cancel/guard the async operation on cleanup.",
    confidence: 88, dismissed: false,
  },
  {
    id: "i3", reviewId: "r1", filePath: "src/hooks/useOnboardingProgress.ts", lineNumber: 12,
    type: "smell", severity: "warning",
    title: "Excessive re-renders from context value",
    explanation: "The context value is a new object on every render, causing all consumers to re-render unnecessarily even when the actual data hasn't changed.",
    suggestion: "Memoize the context value with useMemo, keyed on the actual state values that consumers depend on.",
    confidence: 82, dismissed: false,
  },
  {
    id: "i4", reviewId: "r1", filePath: "src/components/Onboarding/StepForm.tsx", lineNumber: 23,
    type: "smell", severity: "info",
    title: "Magic number in validation logic",
    explanation: "The number 5 appears without explanation in the validation check. It's unclear what this threshold represents.",
    suggestion: "Extract to a named constant like MIN_PASSWORD_LENGTH or MAX_RETRY_ATTEMPTS.",
    confidence: 75, dismissed: false,
  },
  {
    id: "i5", reviewId: "r5", filePath: "src/consumer/kafka.go", lineNumber: 34,
    type: "security", severity: "critical",
    title: "Hardcoded Kafka credentials",
    explanation: "The Kafka broker credentials are hardcoded in the source file. These will be exposed in version control and could be used for unauthorized access.",
    suggestion: "Move credentials to environment variables or a secrets manager. Use os.Getenv() to read them at runtime.",
    confidence: 99, dismissed: false,
  },
  {
    id: "i6", reviewId: "r5", filePath: "src/consumer/kafka.go", lineNumber: 67,
    type: "bug", severity: "critical",
    title: "Missing error handling for consumer rebalancing",
    explanation: "When a consumer group rebalance occurs, the current offset commits may be lost. The code doesn't handle the ErrRebalanceInProgress error, which could lead to message duplication or loss.",
    suggestion: "Implement a ConsumerGroupHandler interface with Setup/Cleanup methods to properly handle partition assignment changes.",
    confidence: 91, dismissed: false,
  },
];

export const mockStats = {
  totalPRsReviewed: 47,
  issuesFound: 156,
  issuesResolved: 112,
  avgQualityScore: 7.4,
};
