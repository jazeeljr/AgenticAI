# API Reference

Complete API documentation for the Code Review Co-Pilot backend.

## Base URL

```
http://localhost:3001/api  # Development
https://api.your-domain.com/api  # Production
```

## Authentication

### Webhook Endpoint
No API key required, but request must include GitHub signature:

```
Headers:
  X-Hub-Signature-256: sha256=<HMAC-SHA256>
  X-GitHub-Event: pull_request
```

### All Other Endpoints
Include API key in header:

```
Headers:
  x-api-key: your-api-key-here
  Content-Type: application/json
```

---

## Repositories

### List All Repositories

```
GET /repositories
```

**Response** (200):
```json
[
  {
    "id": "owner/repo",
    "name": "repo",
    "fullName": "owner/repo",
    "enabled": true,
    "lastReviewDate": "2024-01-15T10:30:00Z",
    "issueCount": 12,
    "language": "typescript"
  }
]
```

**Errors**:
- 401: Missing x-api-key header
- 403: Invalid x-api-key

---

### Create Repository

```
POST /repositories
```

**Request Body**:
```json
{
  "fullName": "owner/repo",
  "language": "typescript"
}
```

**Response** (201):
```json
{
  "id": "owner/repo",
  "name": "repo",
  "fullName": "owner/repo",
  "enabled": true,
  "lastReviewDate": null,
  "issueCount": 0,
  "language": "typescript"
}
```

**Errors**:
- 400: Missing fullName or language
- 409: Repository already exists
- 401/403: Authentication errors

---

### Update Repository Settings

```
PATCH /repositories/:id
```

**Path Parameters**:
- `id` (string) - Repository ID (fullName)

**Request Body**:
```json
{
  "enabled": true
}
```

**Response** (200):
```json
{
  "id": "owner/repo",
  "name": "repo",
  "fullName": "owner/repo",
  "enabled": true,
  "lastReviewDate": "2024-01-15T10:30:00Z",
  "issueCount": 12,
  "language": "typescript"
}
```

**Errors**:
- 400: enabled must be boolean
- 404: Repository not found

---

### Delete Repository

```
DELETE /repositories/:id
```

**Path Parameters**:
- `id` (string) - Repository ID (fullName)

**Response** (200):
```json
{
  "success": true
}
```

**Errors**:
- 404: Repository not found

---

## Reviews (PR Analysis Results)

### List All Reviews

```
GET /reviews
```

**Query Parameters**:
- `repositoryId` (optional, string) - Filter by repository

**Response** (200):
```json
[
  {
    "id": "review_abc123...",
    "repositoryId": "owner/repo",
    "repoName": "owner/repo",
    "prNumber": 42,
    "prTitle": "Add feature X",
    "prAuthor": "john-doe",
    "prAuthorAvatar": "https://avatars.githubusercontent.com/u/123?v=4",
    "branch": "feature/something",
    "baseBranch": "main",
    "status": "completed",
    "qualityScore": 7.5,
    "summary": "Good overall quality. Two security concerns need attention.",
    "criticalCount": 1,
    "warningCount": 3,
    "infoCount": 5,
    "createdAt": "2024-01-15T10:30:00Z"
  }
]
```

---

### Get Single Review

```
GET /reviews/:reviewId
```

**Path Parameters**:
- `reviewId` (string) - Review ID

**Response** (200):
```json
{
  "id": "review_abc123...",
  "repositoryId": "owner/repo",
  "repoName": "owner/repo",
  "prNumber": 42,
  "prTitle": "Add feature X",
  "prAuthor": "john-doe",
  "prAuthorAvatar": "https://avatars.githubusercontent.com/u/123?v=4",
  "branch": "feature/something",
  "baseBranch": "main",
  "status": "completed",
  "qualityScore": 7.5,
  "summary": "Good overall quality. Two security concerns need attention.",
  "criticalCount": 1,
  "warningCount": 3,
  "infoCount": 5,
  "createdAt": "2024-01-15T10:30:00Z"
}
```

**Status Values**:
- `analyzing` - Analysis in progress
- `completed` - Analysis finished successfully
- `failed` - Analysis failed (can retry)

**Errors**:
- 404: Review not found

---

### Retry Failed Analysis

```
POST /reviews/:reviewId/retry
```

**Path Parameters**:
- `reviewId` (string) - Review ID

**Response** (200):
```json
{
  "success": true
}
```

**Use Case**: When a review has status `failed`, call this to re-queue the analysis.

**Errors**:
- 404: Review not found

---

## Issues

### Get Issues from a Review

```
GET /reviews/:reviewId/issues
```

**Path Parameters**:
- `reviewId` (string) - Review ID

**Response** (200):
```json
[
  {
    "id": "issue_xyz789...",
    "reviewId": "review_abc123...",
    "filePath": "src/api/auth.ts",
    "lineNumber": 42,
    "type": "security",
    "severity": "critical",
    "title": "Hardcoded API key in source",
    "explanation": "API key is visible in version control and git history. This is a serious security risk.",
    "suggestion": "Move the API key to environment variables (process.env.API_KEY). Never commit secrets.",
    "confidence": 95,
    "dismissed": false
  },
  {
    "id": "issue_abc456...",
    "reviewId": "review_abc123...",
    "filePath": "src/components/Form.tsx",
    "lineNumber": 156,
    "type": "smell",
    "severity": "warning",
    "title": "Long function (250+ lines)",
    "explanation": "This function is doing too many things. It's hard to test and maintain.",
    "suggestion": "Break this into smaller, single-responsibility functions.",
    "confidence": 85,
    "dismissed": false
  }
]
```

**Issue Types**:
- `bug` - Logic errors, null pointer risks, race conditions
- `security` - Vulnerabilities, hardcoded secrets, insufficient auth
- `smell` - Code quality issues, long functions, duplication
- `architecture` - Design issues, SOLID violations, tight coupling

**Severity Levels**:
- `critical` - Can cause crashes, data loss, or security breaches
- `warning` - Bad practices that will likely cause problems
- `info` - Minor improvements and suggestions

**Errors**:
- 404: Review not found

---

### Toggle Issue Dismissed State

```
PATCH /issues/:issueId/dismiss
```

**Path Parameters**:
- `issueId` (string) - Issue ID

**Response** (200):
```json
{
  "id": "issue_xyz789...",
  "reviewId": "review_abc123...",
  "filePath": "src/api/auth.ts",
  "lineNumber": 42,
  "type": "security",
  "severity": "critical",
  "title": "Hardcoded API key in source",
  "explanation": "API key is visible in version control and git history.",
  "suggestion": "Move to environment variables.",
  "confidence": 95,
  "dismissed": true
}
```

**Behavior**: Toggles the `dismissed` field. If currently dismissed, will un-dismiss.

**Errors**:
- 404: Issue not found

---

### Submit Issue Feedback

```
POST /issues/:issueId/feedback
```

**Path Parameters**:
- `issueId` (string) - Issue ID

**Request Body**:
```json
{
  "helpful": true
}
```

**Response** (200):
```json
{
  "success": true
}
```

**Use Case**: Track which issues are actually helpful for ML training and improvement.

**Errors**:
- 400: helpful must be boolean
- 404: Issue not found

---

## Stats

### Get Overall Statistics

```
GET /stats
```

**Response** (200):
```json
{
  "totalPRsReviewed": 150,
  "issuesFound": 1248,
  "issuesResolved": 342,
  "avgQualityScore": 7.2
}
```

---

## Settings

### Get Analysis Settings

```
GET /settings
```

**Response** (200):
```json
{
  "id": "default",
  "bugs": true,
  "security": true,
  "smells": true,
  "architecture": true,
  "confidenceThreshold": 70,
  "customRules": "{}"
}
```

**Fields**:
- `bugs` (boolean) - Enable bug detection
- `security` (boolean) - Enable security checks
- `smells` (boolean) - Enable code smell detection
- `architecture` (boolean) - Enable architecture analysis
- `confidenceThreshold` (0-100) - Minimum confidence to report issues
- `customRules` (string) - JSON string for future use

---

### Update Analysis Settings

```
PUT /settings
```

**Request Body** (all fields optional):
```json
{
  "bugs": true,
  "security": true,
  "smells": false,
  "architecture": true,
  "confidenceThreshold": 75,
  "customRules": "{}"
}
```

**Response** (200):
```json
{
  "id": "default",
  "bugs": true,
  "security": true,
  "smells": false,
  "architecture": true,
  "confidenceThreshold": 75,
  "customRules": "{}"
}
```

**Errors**:
- 400: Invalid field types or values

---

## GitHub Webhook

### Receive GitHub PR Events

```
POST /webhook/github
```

**Headers Required**:
```
X-Hub-Signature-256: sha256=<HMAC-SHA256>
X-GitHub-Event: pull_request
Content-Type: application/json
```

**Request Body** (from GitHub):
```json
{
  "action": "opened",
  "pull_request": {
    "number": 42,
    "title": "Add feature X",
    "user": {
      "login": "john-doe",
      "avatar_url": "https://avatars.githubusercontent.com/u/123?v=4"
    },
    "head": {
      "ref": "feature/something"
    },
    "base": {
      "ref": "main"
    },
    "repository": {
      "full_name": "owner/repo",
      "name": "repo",
      "language": "TypeScript"
    }
  },
  "repository": {
    "full_name": "owner/repo",
    "name": "repo"
  }
}
```

**Response** (200):
```json
{
  "received": true
}
```

**Processing**:
1. Validates HMAC-SHA256 signature
2. Creates PRReview with status `analyzing`
3. Queues analysis job
4. Returns immediately (async processing)

**Triggered By** (GitHub Actions):
- PR opened
- PR synchronized (new commit)
- PR reopened

**Errors**:
- 401: Invalid or missing X-Hub-Signature-256
- 500: Server error

---

## Error Responses

### 400 Bad Request
```json
{
  "error": "Invalid request body. Field 'enabled' must be boolean."
}
```

### 401 Unauthorized
```json
{
  "error": "Missing x-api-key header"
}
```

### 403 Forbidden
```json
{
  "error": "Invalid API key"
}
```

### 404 Not Found
```json
{
  "error": "Repository not found"
}
```

### 409 Conflict
```json
{
  "error": "Repository already exists"
}
```

### 500 Internal Server Error
```json
{
  "error": "Internal server error"
}
```

---

## Rate Limiting

Currently no rate limiting implemented. For production:
- Frontend should cache results appropriately
- Consider implementing rate limiting middleware
- Use Redis for distributed rate limiting

---

## Webhooks & Tracking

### Events Supported
- ✅ GitHub PR webhooks (opened, synchronize, reopened)
- ✅ Issue feedback tracking
- ⏳ Future: Slack notifications, email digests

---

## Code Examples

### JavaScript/TypeScript

```typescript
const API_KEY = "your-api-key";
const BASE_URL = "http://localhost:3001/api";

// Get repositories
const repos = await fetch(`${BASE_URL}/repositories`, {
  headers: { "x-api-key": API_KEY }
}).then(r => r.json());

// Create repository
const newRepo = await fetch(`${BASE_URL}/repositories`, {
  method: "POST",
  headers: { 
    "x-api-key": API_KEY,
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    fullName: "owner/repo",
    language: "typescript"
  })
}).then(r => r.json());

// Get reviews
const reviews = await fetch(`${BASE_URL}/reviews?repositoryId=owner/repo`, {
  headers: { "x-api-key": API_KEY }
}).then(r => r.json());

// Get issues from review
const issues = await fetch(`${BASE_URL}/reviews/${review.id}/issues`, {
  headers: { "x-api-key": API_KEY }
}).then(r => r.json());

// Dismiss an issue
const dismissed = await fetch(`${BASE_URL}/issues/${issue.id}/dismiss`, {
  method: "PATCH",
  headers: { "x-api-key": API_KEY }
}).then(r => r.json());
```

### cURL

```bash
# Get all repositories
curl -X GET http://localhost:3001/api/repositories \
  -H "x-api-key: your-api-key"

# Create a new repository
curl -X POST http://localhost:3001/api/repositories \
  -H "x-api-key: your-api-key" \
  -H "Content-Type: application/json" \
  -d '{"fullName": "owner/repo", "language": "typescript"}'

# Get stats
curl -X GET http://localhost:3001/api/stats \
  -H "x-api-key: your-api-key"

# Update settings
curl -X PUT http://localhost:3001/api/settings \
  -H "x-api-key: your-api-key" \
  -H "Content-Type: application/json" \
  -d '{"confidenceThreshold": 75}'
```

---

## Pagination

Currently not implemented. Future enhancement:
```
GET /reviews?page=1&limit=20
GET /repositories?page=1&limit=20
```

---

## Filtering

Currently supported filters:
- `GET /reviews?repositoryId=owner/repo`

Future enhancements:
```
GET /reviews?status=completed&sortBy=createdAt&order=desc
GET /issues?severity=critical&dismissed=false
```
