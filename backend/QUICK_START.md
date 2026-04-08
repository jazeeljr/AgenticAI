# Quick Start Guide

## Setting Up the Complete System

This guide walks you through setting up both the frontend and backend together.

## Prerequisites

- Node.js 18+
- GitHub account with personal access token
- Anthropic API key
- ngrok or similar tool (for local webhook testing)

## Step 1: Frontend Setup (Already Done)

The frontend is already built and running on `http://localhost:5173` (Vite default).

## Step 2: Backend Setup

### 2.1 Install Dependencies

```bash
cd backend
npm install
```

### 2.2 Get Required Credentials

1. **GitHub Token**:
   - Go to https://github.com/settings/tokens/new
   - Select scopes: `public_repo`, `read:repo_hook`
   - Save the token

2. **Anthropic API Key**:
   - Sign up at https://console.anthropic.com
   - Create an API key from the dashboard

3. **Choose API Key**:
   - Generate a random secret for `API_KEY` (e.g., `openssl rand -hex 32`)

### 2.3 Configure Environment

Create `.env` file:

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
GITHUB_TOKEN=ghp_yourtokenhere
ANTHROPIC_API_KEY=sk-ant-yourkeyhere
GITHUB_WEBHOOK_SECRET=your-webhook-secret
API_KEY=your-api-key-here
PORT=3001
NODE_ENV=development
```

### 2.4 Start Backend

```bash
npm run dev
```

You should see:
```
✅ Server running on http://localhost:3001
📝 Webhook endpoint: POST http://localhost:3001/api/webhook/github
🔑 All other endpoints require x-api-key header
```

## Step 3: Frontend Configuration

The frontend is configured to call the backend. Update the base API URL in the frontend if needed.

Check frontend's API configuration in `src/` to ensure it's calling:
- `http://localhost:3001/api/...` (development)

## Step 4: Test the API

### 4.1 Create a Repository

```bash
curl -X POST http://localhost:3001/api/repositories \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-api-key-here" \
  -d '{
    "fullName": "owner/repo-name",
    "language": "typescript"
  }'
```

### 4.2 Get Repositories

```bash
curl -X GET http://localhost:3001/api/repositories \
  -H "x-api-key: your-api-key-here"
```

### 4.3 Get Settings

```bash
curl -X GET http://localhost:3001/api/settings \
  -H "x-api-key: your-api-key-here"
```

## Step 5: GitHub Webhook Setup (Optional - For Real PRs)

To test with real GitHub PRs, you need to:

1. **Expose your local server** (use ngrok):
   ```bash
   ngrok http 3001
   ```
   This gives you a URL like `https://abc123.ngrok.io`

2. **Add webhook to GitHub repository**:
   - Go to your repo → Settings → Webhooks → Add webhook
   - **Payload URL**: `https://abc123.ngrok.io/api/webhook/github`
   - **Content type**: `application/json`
   - **Secret**: Same as `GITHUB_WEBHOOK_SECRET` in your `.env`
   - **Events**: Pull requests
   - **Active**: ✓

3. **Create a PR** in your repository
   - The webhook will trigger
   - Analysis will run in the background
   - Check `/api/reviews` to see results

## Step 6: Test PR Analysis (Without Real GitHub)

You can manually create a review to test:

```bash
# Create a review (manually)
curl -X POST http://localhost:3001/api/reviews \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-api-key-here" \
  -d '{
    "repositoryId": "owner/repo-name",
    "prNumber": 1,
    "prTitle": "Test PR",
    ...
  }'
```

Then check the analysis results:

```bash
curl -X GET http://localhost:3001/api/reviews \
  -H "x-api-key: your-api-key-here"
```

## Development Workflow

### Terminal 1: Frontend
```bash
cd code-companion-pro-40-main
npm run dev
# Runs on http://localhost:5173
```

### Terminal 2: Backend
```bash
cd code-companion-pro-40-main/backend
npm run dev
# Runs on http://localhost:3001
```

Both servers have hot-reload enabled.

## Building for Production

### Backend

```bash
cd backend
npm run build
```

This creates `dist/` directory. For production:

```bash
npm start
```

### Frontend

The frontend build is already available:

```bash
cd code-companion-pro-40-main
npm run build
# Creates dist/ folder
```

Serve the frontend build:

```bash
npm run preview
```

## Deploying

### Simple Node.js Hosting

1. Push code to GitHub
2. Deploy backend to:
   - Vercel (serverless Node.js)
   - Railway
   - Render
   - Heroku (free tier ended)
   - AWS (EC2, Lambda)

3. Set environment variables on hosting platform
4. Point GitHub webhook to production URL

### With Docker

Create `backend/Dockerfile`:

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist/ ./dist/
CMD ["npm", "start"]
```

Build and run:

```bash
docker build -t code-review-backend .
docker run -p 3001:3001 --env-file .env code-review-backend
```

## Troubleshooting

### Backend won't start
```bash
# Check if port 3001 is already in use
lsof -i :3001

# Kill the process
kill -9 <PID>
```

### Database locked error
```bash
# SQLite error - close other connections
# Usually happens with multiple instances running
rm data/codereview.db  # Fresh database
```

### Claude API errors
- Check `ANTHROPIC_API_KEY` is correct
- Verify you have API credits
- Check rate limits

### GitHub webhook not working
- Verify webhook URL is accessible
- Check `GITHUB_WEBHOOK_SECRET` matches
- Review GitHub webhook delivery logs

### Frontend can't reach backend
- Ensure backend is running on port 3001
- Check CORS if needed (add to backend/index.ts)
- Verify frontend API URL configuration

## Next Steps

1. ✅ Backend running
2. ✅ Frontend running
3. ✅ GitHub webhook configured (optional)
4. Create repositories in the UI
5. Create/update PRs to trigger analysis
6. Review findings in the dashboard

## API Documentation

See [backend/README.md](./README.md) for complete API documentation.

## Support

For issues:
1. Check logs for error messages
2. Verify all environment variables are set
3. Ensure services are accessible (GitHub, Anthropic)
4. Check GitHub webhook delivery logs
