# Code Review Co-Pilot Backend

A production-ready Node.js/Express backend that powers an AI-powered code review system. Analyzes pull requests using Claude AI and provides detailed code reviews with issue detection.

## Features

- **GitHub Webhook Integration**: Automatically triggers analysis on PR creation/updates
- **AI-Powered Analysis**: Uses Claude Sonnet for intelligent code review
- **Issue Detection**: Identifies bugs, security issues, code smells, and architecture problems
- **SQLite Database**: Easy to swap for PostgreSQL
- **Async Processing**: Non-blocking queue for PR analysis
- **RESTful API**: Full API matching frontend data contracts
- **Signature Validation**: HMAC signature verification for GitHub webhooks
- **API Key Auth**: Simple x-api-key authentication on regular endpoints

## Architecture

```
┌─────────────────┐
│  GitHub Webhook │
└────────┬────────┘
         │
         ├─ Signature Validation
         ├─ Create PR Review
         └─ Queue Analysis
              │
              ▼
    ┌──────────────────────┐
    │ Analysis Processor   │
    │  (Background Job)    │
    └──────────┬───────────┘
              │
              ├─ Fetch PR Diff
              ├─ Chunk Files
              └─ Call Claude API
                    │
                    ▼
              ┌──────────────┐
              │ Claude API   │
              │ (Analysis)   │
              └──────────────┘
              │
              ▼
    ┌──────────────────────┐
    │ Store Issues in DB   │
    │ Update Review Status │
    └──────────────────────┘
              │
              ▼
    ┌──────────────────────┐
    │  Frontend API Calls  │
    │  (Get Results)       │
    └──────────────────────┘
```

## Setup

### Prerequisites

- Node.js 18+ (or Bun)
- npm or yarn or bun

### Installation

```bash
# From the backend directory
npm install

# or with yarn
yarn install

# or with bun
bun install
```

### Environment Configuration

1. Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

2. Fill in required environment variables:

```env
# GitHub API token (Personal Access Token)
# Needs: public_repo, read:repo_hook
GITHUB_TOKEN=ghp_xxxxxxxxxxxx

# Webhook secret (set this when configuring GitHub webhook)
GITHUB_WEBHOOK_SECRET=your-webhook-secret-here

# Anthropic API key
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxx

# Backend API key (for protecting non-webhook endpoints)
API_KEY=your-secret-api-key-here

# Port (default 3001)
PORT=3001

# Environment
NODE_ENV=development

# Optional: PostgreSQL connection (if using PostgreSQL instead of SQLite)
# DATABASE_URL=postgresql://user:password@localhost:5432/codereview
```

## Development

### Start Development Server

```bash
npm run dev
```

The server will start with hot-reload at `http://localhost:3001`

### Build for Production

```bash
npm run build
```

This compiles TypeScript to `dist/` directory.

### Start Production Server

```bash
npm start
```

## API Endpoints

### Public Endpoints

#### GitHub Webhook

```
POST /api/webhook/github
Headers: X-Hub-Signature-256: sha256=...
```

Triggered by GitHub on PR events. Returns `{ received: true }`.

### Protected Endpoints (require x-api-key header)

#### Repositories

```
GET    /api/repositories              → Repository[]
POST   /api/repositories              → Repository
PATCH  /api/repositories/:id          → Repository
DELETE /api/repositories/:id          → { success: true }
```

#### Reviews

```
GET    /api/reviews                   → PRReview[]
GET    /api/reviews?repositoryId=X    → PRReview[]
GET    /api/reviews/:reviewId         → PRReview
POST   /api/reviews/:reviewId/retry   → { success: true }
```

#### Issues

```
GET    /api/reviews/:reviewId/issues  → Issue[]
PATCH  /api/issues/:issueId/dismiss   → Issue
POST   /api/issues/:issueId/feedback  → { success: true }
```

#### Stats

```
GET    /api/stats                     → Stats
```

#### Settings

```
GET    /api/settings                  → AnalysisSettings
PUT    /api/settings                  → AnalysisSettings
```

## Testing Endpoints

### Using cURL

```bash
# Get repositories
curl -X GET http://localhost:3001/api/repositories \
  -H "x-api-key: your-api-key"

# Create a repository
curl -X POST http://localhost:3001/api/repositories \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-api-key" \
  -d '{
    "fullName": "owner/repo",
    "language": "typescript"
  }'

# Get current settings
curl -X GET http://localhost:3001/api/settings \
  -H "x-api-key: your-api-key"

# Update settings
curl -X PUT http://localhost:3001/api/settings \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-api-key" \
  -d '{
    "bugs": true,
    "security": true,
    "smells": true,
    "architecture": true,
    "confidenceThreshold": 70,
    "customRules": "{}"
  }'
```

## GitHub Webhook Setup

1. Go to your repository settings → **Webhooks**
2. Click **Add webhook**
3. Set **Payload URL** to: `https://your-domain.com/api/webhook/github`
4. Set **Content type** to: `application/json`
5. **Secret**: Enter the value of `GITHUB_WEBHOOK_SECRET` from your `.env`
6. **Events**: Select:
   - Pull requests
7. Check **Active**
8. Click **Add webhook**

## Database Schema

### SQLite (Default)

Tables:

- `repositories` - Tracked GitHub repositories
- `pr_reviews` - Pull request analysis runs
- `issues` - Code issues found during analysis
- `analysis_settings` - User analysis preferences
- `analysis_queue` - Background job queue

### Migrating to PostgreSQL

The code is designed to support PostgreSQL with minimal changes:

1. Install `pg` driver: `npm install pg`
2. Replace the database layer in `src/db.ts` to use PostgreSQL
3. Update connection string in `.env`:
   ```
   DATABASE_URL=postgresql://user:password@localhost:5432/codereview
   ```

## How It Works

### PR Analysis Flow

1. **Webhook Receives** → GitHub sends PR event to `/api/webhook/github`
2. **Signature Validation** → Request is verified using HMAC-SHA256
3. **Review Created** → PR review record created with status `analyzing`
4. **Job Queued** → Analysis job queued in background
5. **PR Diff Fetched** → GitHub API called to get all file changes
6. **File Chunking** → Large diffs split into manageable chunks (≤8000 tokens)
7. **Claude Analysis** → Each chunk analyzed by Claude for issues
8. **Results Aggregated** → All issues combined, quality score calculated
9. **DB Updated** → Issues stored, review status changed to `completed`
10. **Frontend Polls** → Frontend fetches review data via `/api/reviews/:reviewId`

### Issue Classification

- **Bug**: Logic errors, null pointer risks, race conditions
- **Security**: Hardcoded secrets, SQL injection, missing auth checks
- **Smell**: Long functions, deep nesting, duplicated code
- **Architecture**: Tight coupling, missing abstractions, SOLID violations

### Severity Levels

- **Critical**: Data loss, security breach, production crashes
- **Warning**: Bad practices that will likely cause bugs
- **Info**: Minor improvements, style suggestions

## Performance Considerations

- **Async Processing**: Analysis happens in background, webhook returns immediately
- **Token Chunking**: Large PRs split into ~8KB token chunks to optimize API calls
- **Database Indexing**: Key queries indexed for fast lookups
- **Connection Pooling**: Reuses database connections (better-sqlite3 optimized)

## Error Handling

- **Failed Analysis**: Automatic retry (up to 3 times)
- **API Errors**: Graceful fallbacks with error messages
- **Signature Validation**: Rejects unsigned webhooks (401)
- **Missing Auth**: Rejects requests without API key (401)
- **Invalid Data**: Returns 400 with error details

## Monitoring

Check analysis queue status:

```bash
sqlite3 data/codereview.db "SELECT * FROM analysis_queue WHERE status != 'completed' ORDER BY createdAt DESC;"
```

View recent issues:

```bash
sqlite3 data/codereview.db "SELECT * FROM issues ORDER BY createdAt DESC LIMIT 20;"
```

## Troubleshooting

### Webhooks not triggering

- Check `GITHUB_WEBHOOK_SECRET` matches GitHub webhook secret
- Verify server is accessible from internet (GitHub must reach your endpoint)
- Check GitHub webhook delivery logs for errors

### Analysis not completing

- Verify `ANTHROPIC_API_KEY` is correct
- Check rate limits on Anthropic API
- Look at application logs for error messages

### Empty analysis results

- Verify PR files contain actual code changes (binary files are skipped)
- Check settings to ensure analysis categories are enabled
- Review Claude system prompt configuration

## Production Deployment

1. **Environment Setup**: Configure production `.env` file
2. **Build**: Run `npm run build`
3. **Database**: Initialize database on first run
4. **Start**: Run `npm start`
5. **Monitoring**: Set up logging and error tracking
6. **Scaling**: Consider async job queue (Bull, RabbitMQ) for high volume

## License

MIT
