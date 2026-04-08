# Module Architecture

## Module Dependency Graph

```
┌──────────────────────────────────────────────────────────────────┐
│                      index.ts (Express App)                       │
│                   (All routes & server setup)                     │
└─────────────────────────────────────────────────────────────────┬┘
      │                    │                      │
      │                    │                      │
      ▼                    ▼                      ▼
┌─────────────┐      ┌──────────────┐      ┌──────────────────┐
│middleware.ts│      │webhook.ts    │      │analysis.ts       │
│ (API Keys)  │      │(GH Validation│      │(Job Processing)  │
└─────────────┘      │Create Review)│      └─────────┬────────┘
                     │Queue Job)    │                │
                     └──────┬───────┘                │
                            │                       │
                            ▼                       │
                      ┌──────────────┐              │
                      │github.ts     │              │
                      │(Fetch Diff)  │              │
                      └──────────────┘              │
                                                    │
                      ┌─────────────────────────────┘
                      │
                      ▼
                ┌──────────────────┐
                │analyzer.ts       │
                │(Claude API Call) │
                └─────────┬────────┘
                          │
      ┌───────────────────┼───────────────────┐
      │                   │                   │
      ▼                   ▼                   ▼
┌────────────┐      ┌────────────┐      ┌────────────┐
│types.ts    │      │db.ts       │      │.env        │
│(Interfaces)│      │(Database)  │      │(Config)    │
└────────────┘      └────────────┘      └────────────┘
```

## File Descriptions

### `src/index.ts` (Main Server)
**Purpose**: Express server setup and all API routes

**Key Exports**:
- Express app instance
- All endpoint handlers

**Dependencies**:
- Express (framework)
- dotenv (config)
- db (database)
- middleware (auth)
- webhook (GitHub handler)
- analysis (job processor)

**Routes Defined**:
- 🔓 POST /webhook/github (no auth)
- 🔐 All others (require x-api-key)

---

### `src/types.ts` (Type Definitions)
**Purpose**: TypeScript interfaces matching frontend contracts

**Key Types**:
- `Repository` - Tracked repo metadata
- `PRReview` - Analysis result for a PR
- `Issue` - Code issue found
- `AnalysisSettings` - User configuration
- `ClaudeAnalysisResult` - Claude API response
- `GitHubPRData` - PR metadata
- `GitHubFileDiff` - File diff from GitHub

**No External Dependencies**

**Used By**:
- db.ts (type-safe database operations)
- index.ts (route responses)
- analyzer.ts (structuring Claude output)
- github.ts (GitHub API parsing)

---

### `src/db.ts` (Database Layer)
**Purpose**: SQLite abstractions  (easily swappable to PostgreSQL)

**Key Exports** (Functions):
- `initializeDatabase()` - Set up tables
- `getDatabase()` - Get DB connection

**Repository Operations**:
- `createRepository()`, `getRepository()`, `getRepositories()`
- `updateRepository()`, `deleteRepository()`

**PR Review Operations**:
- `createPRReview()`, `getPRReview()`, `getPRReviews()`
- `updatePRReviewStatus()`, `updatePRReviewAnalysis()`

**Issue Operations**:
- `createIssue()`, `getIssue()`, `getIssuesByReview()`
- `updateIssueDismissed()`

**Settings Operations**:
- `getSettings()`, `updateSettings()`

**Stats**:
- `getStats()` - Aggregate statistics

**Queue**:
- `enqueueAnalysis()`, `getQueuedAnalyses()`, `updateQueueItemStatus()`

**Dependencies**:
- better-sqlite3 (database driver)
- types.ts (interfaces)

**Implementation Details**:
- Single SQLite file at `data/codereview.db`
- Foreign key constraints enabled
- Prepared statements for safety
- Indexes on common queries

---

### `src/github.ts` (GitHub Integration)
**Purpose**: Interact with GitHub API

**Key Exports** (Functions):
- `fetchPRDiff()` - Get files changed in PR
- `fetchPRDetails()` - Get PR metadata
- `extractAddedLines()` - Parse diff patch
- `buildDiffContext()` - Format for Claude

**Parameters**:
- Uses GITHUB_TOKEN from env
- Takes owner, repo, PR number

**Returns**:
- Array of `GitHubFileDiff` objects
- `GitHubPRData` with metadata

**Dependencies**:
- axios (HTTP client)
- types.ts (interfaces)

**Error Handling**:
- Throws on HTTP errors
- Validates required fields

---

### `src/analyzer.ts` (Claude Integration)
**Purpose**: Call Claude Sonnet for code analysis

**Key Exports** (Functions):
- `analyzeFileDiff()` - Analyze single file
- `estimateTokens()` - Token counting
- `chunkFilesForAnalysis()` - Split large diffs

**System Prompt**:
- Embedded (won't inline here - see code)
- Filters by enabled categories
- Applies confidence threshold

**Response Parsing**:
- Handles JSON from Claude
- Supports markdown code blocks
- Validates issue types/severity

**Dependencies**:
- @anthropic-ai/sdk (Claude API)
- types.ts (interfaces)
- github.ts (formatting)

**Configuration From Settings**:
- bugs, security, smells, architecture (enabled?)
- confidenceThreshold (0-100)

---

### `src/analysis.ts` (Analysis Pipeline)
**Purpose**: Background job processing for PR analysis

**Key Exports** (Functions):
- `startAnalysisProcessor()` - Start 5s polling loop
- `processQueuedAnalyses()` - Process one batch
- `analyzeReview()` - Full analysis for one PR
- `retryAnalysis()` - Manual retry trigger

**Flow**:
1. Check queue for pending jobs (every 5 seconds)
2. For each queued review:
   - Fetch PR diff from GitHub
   - Filter to text files only
   - Chunk by token count
   - Analyze each chunk with Claude
   - Aggregate results
   - Store in database
   - Mark job as complete

**Database Updates**:
- Stores issues
- Updates review with qualityScore, summary, counts
- Updates repository metadata
- Marks queue item complete/failed

**Error Handling**:
- Catches analysis errors
- Auto-retries up to 3 times
- Marks review as failed after max retries

**Dependencies**:
- db.ts (database)
- github.ts (fetch PR diff)
- analyzer.ts (Claude analysis)

---

### `src/webhook.ts` (GitHub Webhook Handler)
**Purpose**: Handle GitHub push events, validate signatures

**Key Exports** (Functions):
- `verifyGitHubSignature()` - HMAC-SHA256 validation
- `handleGitHubWebhook()` - Process GitHub event

**Webhook Flow**:
1. Verify X-Hub-Signature-256 header
2. Ignore non-pull_request events
3. Ignore unwanted actions (only: opened, synchronize, reopened)
4. Create or get repository
5. Skip if repo is disabled
6. Create PR Review (status: "analyzing")
7. Queue analysis job
8. Return immediately

**Types**:
- `GitHubWebhookPayload` - Full webhook body

**Dependencies**:
- crypto (HMAC validation)
- types.ts (interfaces)
- db.ts (create review + queue)

**Security**:
- Timing-safe comparison for HMAC
- Validates signature before processing

---

### `src/middleware.ts` (Authentication)
**Purpose**: API key authentication middleware

**Key Exports**:
- `apiKeyAuth()` - Express middleware

**Flow**:
1. Check x-api-key header
2. Compare to API_KEY env var
3. Reject if missing or invalid
4. Attach to request object

**Types**:
- `AuthenticatedRequest` - Extended Request type

**Dependencies**:
- Express types

---

## Data Flow Examples

### Example 1: GitHub PR Received

```
User creates PR
    ↓
GitHub sends webhook to /api/webhook/github
    ↓
verifyGitHubSignature() validates HMAC
    ↓
handleGitHubWebhook() processes event
    ├─ db.createRepository() if needed
    ├─ db.createPRReview() with status "analyzing"
    └─ db.enqueueAnalysis() adds to queue
    ↓
handleGitHubWebhook() returns {received: true}
    ↓
[Background] processQueuedAnalyses() runs every 5s
    ├─ db.getQueuedAnalyses() fetches pending
    ├─ fetchPRDiff() gets files from GitHub
    ├─ chunkFilesForAnalysis() splits by tokens
    ├─ analyzeFileDiff() calls Claude for each chunk
    ├─ db.createIssue() stores each issue
    ├─ db.updatePRReviewAnalysis() updates counts
    └─ db.updateQueueItemStatus() marks complete
    ↓
Frontend polls GET /api/reviews/:reviewId
    ├─ Returns review with status "completed"
    └─ Returns issues via GET /api/reviews/:reviewId/issues
```

### Example 2: API Request

```
Frontend requests GET /api/repositories
    ↓
apiKeyAuth middleware
    ├─ Checks x-api-key header
    ├─ Compares to API_KEY env var
    └─ Rejects or allows
    ↓
index.ts route handler
    ├─ db.getRepositories()
    └─ Returns JSON array
    ↓
Frontend receives response
```

---

## Environment Dependencies

### From `.env`

```typescript
process.env.GITHUB_TOKEN        // Used by: github.ts
process.env.GITHUB_WEBHOOK_SECRET // Used by: webhook.ts
process.env.ANTHROPIC_API_KEY   // Used by: analyzer.ts
process.env.API_KEY             // Used by: middleware.ts
process.env.PORT                // Used by: index.ts
process.env.NODE_ENV            // Used by: index.ts
process.env.DATABASE_URL        // Used by: db.ts (PostgreSQL only)
```

---

## Adding New Features

### Example: Add Issue Filtering by Type

1. **Update types.ts**:
   - Add to GET /reviews query params

2. **Update db.ts**:
   - Add new query: `getIssuesByType(type)`

3. **Update index.ts**:
   - Add route handler to use new query

4. **Update analyzer.ts**:
   - Update Claude prompt if needed

### Example: PostgreSQL Migration

1. Replace `better-sqlite3` with `pg`
2. Rewrite `db.ts` to use PostgreSQL client
3. Add connection pooling (pg-pool)
4. Run migrations in database

---

## Module Testing

### Unit Test Example

```typescript
// test/db.test.ts
import { describe, test, expect, beforeAll } from "vitest";
import { initializeDatabase, createRepository } from "../src/db";

describe("Database", () => {
  beforeAll(() => {
    initializeDatabase();
  });

  test("should create repository", () => {
    const repo = createRepository(
      "test-id",
      "test",
      "owner/test",
      "typescript"
    );
    expect(repo.name).toBe("test");
    expect(repo.enabled).toBe(true);
  });
});
```

---

## Performance Notes

### Optimization Opportunities

1. **Caching**
   - Cache repository list in memory
   - Cache settings (rarely change)
   - Use Redis for distributed cache

2. **Database**
   - Add indexes on frequently queried columns
   - Implement connection pooling
   - Partition issues table by date

3. **API**
   - Implement pagination
   - Add response compression
   - Cache HTTP responses

4. **Analysis**
   - Parallelize Claude calls
   - Use async/await throughout
   - Implement backpressure on job queue

---

## Debugging

### Enable Verbose Logging

Modify `index.ts`:
```typescript
app.use((req, res, next) => {
  console.log(`${Date.now()} ${req.method} ${req.path}`);
  next();
});
```

### Database Inspection

```bash
sqlite3 data/codereview.db
> .tables
> SELECT * FROM pr_reviews LIMIT 5;
> SELECT COUNT(*) FROM issues;
```

### Check Queue Status

```bash
sqlite3 data/codereview.db
> SELECT status, COUNT(*) FROM analysis_queue GROUP BY status;
```

---

## Summary for Developers

- **index.ts**: Start here - all routes
- **types.ts**: Reference for all data structures
- **db.ts**: How data is stored/retrieved
- **analyzer.ts**: How Claude is called
- **github.ts**: How GitHub API is used
- **webhook.ts**: How GitHub events are received
- **middleware.ts**: How API requests are authenticated

Each module has a single responsibility and limited external dependencies.
