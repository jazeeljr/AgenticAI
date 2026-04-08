# Deployment Guide

Complete guide to deploying the Code Review Co-Pilot backend to production.

## Pre-Deployment Checklist

- [ ] All environment variables configured
- [ ] Database migrated to PostgreSQL (optional but recommended)
- [ ] Tests passing
- [ ] API key is strong and secure
- [ ] GitHub webhook secret is set
- [ ] Anthropic API key has sufficient credits
- [ ] GitHub token has proper scope limits
- [ ] HTTPS certificate ready
- [ ] Monitoring/logging configured

---

## Option 1: Vercel (Recommended for Serverless)

Vercel doesn't work well with persistent SQLite. Use PostgreSQL.

### 1. Prepare

```bash
# Update DATABASE_URL to use PostgreSQL
# Configure in Vercel dashboard under Environment Variables
```

### 2. Connect Repository

1. Push to GitHub
2. Go to https://vercel.com
3. Click "New Project"
4. Select your repository
5. Configure:
   - **Framework**: Other
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `npm install`

### 3. Environment Variables

In Vercel dashboard → Settings → Environment Variables:

```
GITHUB_TOKEN=ghp_...
GITHUB_WEBHOOK_SECRET=...
ANTHROPIC_API_KEY=sk-ant-...
API_KEY=...
NODE_ENV=production
```

### 4. Deploy

```bash
npm run build
vercel deploy --prod
```

**Issues**: Serverless functions have 5-10 min timeout. Analysis jobs might exceed this.
**Solution**: Use background jobs with a queue service (Bull/RabbitMQ).

---

## Option 2: Railway (Easiest)

Great for full-stack applications with persistent storage.

### 1. Setup

```bash
npm install -g railway
```

### 2. Connect Account

```bash
railway login
```

### 3. Initialize Project

```bash
cd backend
railway init
```

### 4. Configure Environment

Create `railway.toml`:

```toml
[build]
builder = "nixpacks"
watchPatterns = ["src/**/*.ts"]

[deploy]
startCommand = "npm start"
```

### 5. Add Environment Variables

```bash
railway variables:set GITHUB_TOKEN=ghp_...
railway variables:set GITHUB_WEBHOOK_SECRET=...
railway variables:set ANTHROPIC_API_KEY=sk-ant-...
railway variables:set API_KEY=...
railway variables:set NODE_ENV=production
railway variables:set DATABASE_URL=postgresql://...
```

### 6. Deploy

```bash
railway up
```

### 7. Get URL

```bash
railway logs
```

Look for the URL in logs.

---

## Option 3: Docker + Any Cloud

### Dockerfile Provided

See `Dockerfile` in this repository.

### Build Image

```bash
docker build -t code-review-backend:latest .
```

### Push to Registry

```bash
# Docker Hub
docker tag code-review-backend:latest username/code-review-backend:latest
docker push username/code-review-backend:latest

# GitHub Container Registry
docker tag code-review-backend:latest ghcr.io/username/code-review-backend:latest
docker push ghcr.io/username/code-review-backend:latest
```

### Deploy on Cloud Providers

#### Google Cloud Run

```bash
gcloud run deploy code-review-backend \
  --image ghcr.io/username/code-review-backend:latest \
  --platform managed \
  --set-env-vars GITHUB_TOKEN=ghp_... \
  --set-env-vars DATABASE_URL=postgresql://...
```

#### AWS ECS

1. Create ECR repository
2. Push image to ECR
3. Create ECS task definition
4. Create ECS service
5. Configure load balancer

```bash
aws ecr create-repository --repository-name code-review-backend

aws ecr get-login-password --region us-east-1 | \
  docker login --username AWS --password-stdin \
  123456789.dkr.ecr.us-east-1.amazonaws.com

docker tag code-review-backend:latest \
  123456789.dkr.ecr.us-east-1.amazonaws.com/code-review-backend:latest

docker push \
  123456789.dkr.ecr.us-east-1.amazonaws.com/code-review-backend:latest
```

#### DigitalOcean App Platform

1. Go to https://cloud.digitalocean.com/apps
2. Click "Create App"
3. Select your GitHub repository
4. Configure:
   - **Build Command**: `npm run build`
   - **Run Command**: `npm start`
5. Add environment variables
6. Deploy

---

## Option 4: Traditional VPS (AWS EC2, Linode, DigitalOcean)

### 1. Setup Server

```bash
# SSH into server
ssh root@your-server-ip

# Update system
apt update && apt upgrade -y

# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
apt install -y nodejs

# Install Git
apt install -y git

# Install Nginx (reverse proxy)
apt install -y nginx

# Install PostgreSQL
apt install -y postgresql postgresql-contrib
```

### 2. Setup Application

```bash
# Clone repository
cd /opt
git clone https://github.com/your-org/code-review-copilot.git
cd code-review-copilot/backend

# Install dependencies
npm install

# Build
npm run build
```

### 3. Configure Environment

```bash
cp .env.example .env
nano .env  # Edit with your values
```

### 4. Setup PostgreSQL

```bash
sudo -u postgres psql

CREATE DATABASE codereview;
CREATE USER codereview WITH PASSWORD 'your-secure-password';
GRANT ALL PRIVILEGES ON DATABASE codereview TO codereview;
\q
```

Update `.env`:
```
DATABASE_URL=postgresql://codereview:password@localhost:5432/codereview
```

### 5. Setup PM2 (Process Manager)

```bash
npm install -g pm2

# Start application
pm2 start npm --name "code-review-backend" -- start

# Make it restart on reboot
pm2 startup
pm2 save
```

### 6. Configure Nginx

Create `/etc/nginx/sites-available/code-review-backend`:

```nginx
upstream backend {
    server 127.0.0.1:3001;
}

server {
    listen 80;
    server_name api.your-domain.com;

    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.your-domain.com;

    ssl_certificate /etc/letsencrypt/live/api.your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.your-domain.com/privkey.pem;

    client_max_body_size 10M;

    location / {
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 7. Enable Nginx Site

```bash
sudo ln -s /etc/nginx/sites-available/code-review-backend \
    /etc/nginx/sites-enabled/

sudo nginx -t
sudo systemctl restart nginx
```

### 8. Setup SSL with Let's Encrypt

```bash
apt install -y certbot python3-certbot-nginx

sudo certbot certonly --standalone -d api.your-domain.com
```

---

## Production Configuration

### Environment Variables (Production)

```env
NODE_ENV=production
PORT=3001
DATABASE_URL=postgresql://user:pass@db-host:5432/codereview
GITHUB_TOKEN=ghp_xxx...
GITHUB_WEBHOOK_SECRET=xxx...
ANTHROPIC_API_KEY=sk-ant-xxx...
API_KEY=strong-random-key...
```

### Database Optimization

```sql
-- Create indexes for faster queries
CREATE INDEX idx_reviews_status ON pr_reviews(status);
CREATE INDEX idx_reviews_repo ON pr_reviews(repositoryId);
CREATE INDEX idx_issues_review ON issues(reviewId);
CREATE INDEX idx_issues_severity ON issues(severity);
CREATE INDEX idx_queue_status ON analysis_queue(status);
```

### Monitoring

Use one of:
- **Prometheus + Grafana**: Metrics and dashboards
- **Datadog**: Full APM
- **New Relic**: Application monitoring
- **CloudWatch**: AWS native monitoring

### Logging

Send logs to:
- **ELK Stack** (Elasticsearch, Logstash, Kibana)
- **Splunk**: Log analysis
- **CloudWatch**: AWS native
- **Papertrail**: Log aggregation SaaS

---

## Health Checks

### Manual Health Check

```bash
curl http://your-api/api/stats \
  -H "x-api-key: your-api-key"
```

### Automated Monitoring

```bash
# Every 5 minutes, check health
*/5 * * * * curl -f http://your-api/api/stats \
  -H "x-api-key: your-key" || alert_admin@example.com
```

---

## Scaling Considerations

### Current Bottlenecks

1. **Analysis Processing**: Linear, one PR at a time
2. **Database**: SQLite limited to single connection
3. **AI API**: Rate limited by Anthropic

### Scaling Solutions

1. **Parallelization**
   - Use Redis for job queue
   - Multiple analysis workers
   - Worker pool with Bull/RabbitMQ

2. **Database**
   - SQLite → PostgreSQL
   - Add connection pooling
   - Read replicas

3. **Caching**
   - Cache repository metadata
   - Cache analysis results
   - Use Redis for session data

4. **Load Balancing**
   - Multiple backend instances
   - HAProxy or Nginx load balancer
   - Sticky sessions for analysis queue

### High-Volume Configuration

```
┌─────────────────────────────────────┐
│         Load Balancer               │
│        (Nginx/HAProxy)              │
└────────────┬────────────────────────┘
             │
    ┌────────┼────────┬────────┐
    │        │        │        │
┌───▼──┐ ┌──▼───┐ ┌──▼───┐ ┌─▼────┐
│App 1 │ │App 2 │ │App 3 │ │App N │
└───┬──┘ └──┬───┘ └──┬───┘ └─┬────┘
    │       │       │       │
    └───────┼───────┼───────┘
            │
        ┌───▼────────────┐
        │   PostgreSQL   │
        │   (Primary)    │
        └───┬────────────┘
            │
    ┌───────┴───────┐
    │               │
┌───▼───┐      ┌───▼───┐
│ Replica│      │Replica│
└────────┘      └────────┘

┌──────────────────────────┐
│  Redis (Job Queue)       │
│  (Background Workers)    │
└──────────────────────────┘
```

---

## Rollback

### If Deployment Fails

1. **Vercel**: Automatic rollback available
2. **Railway**: Revert to previous deployment
3. **VPS**: Use PM2 to manage versions
4. **Docker**: Deploy previous image tag

```bash
# VPS - rollback with PM2
pm2 list
pm2 restart code-review-backend
# Or manually pull previous commit
git checkout main~1
npm install && npm run build
pm2 start npm --name "code-review-backend" -- start
```

---

## Post-Deployment

### 1. Verify

```bash
# Check API is running
curl https://api.your-domain.com/api/stats \
  -H "x-api-key: your-api-key"

# Should return 200 with stats
```

### 2. Configure GitHub Webhook

In GitHub repository settings:

```
Payload URL: https://api.your-domain.com/api/webhook/github
Secret: your-webhook-secret
Events: Pull requests
Active: ✓
```

### 3. Test Webhook

Create a PR in test repository to trigger analysis.

### 4. Monitor

Check logs for errors:
```bash
# VPS
pm2 logs code-review-backend

# Vercel/Railway
# View in dashboard
```

### 5. Backup

```sql
-- Daily PostgreSQL backup
0 2 * * * pg_dump codereview > /backups/codereview-$(date +\%Y\%m\%d).sql
```

---

## Common Issues

### High Memory Usage

- Increase chunk size limit
- Process fewer files in parallel
- Monitor with `free -h` or cloud dashboard

### Database Connection Errors

- Check DATABASE_URL format
- Verify network connectivity
- Increase connection pool size

### API Rate Limiting

- Implement request rate limiting
- Cache responses
- Use queue system for batch jobs

### Analysis Timeouts

- Increase timeout in reverseproxy config
- Break large PRs into smaller jobs
- Use background job workers

---

## Maintenance

### Regular Tasks

```bash
# Weekly: Update dependencies
npm update

# Monthly: Security audit
npm audit fix

# Quarterly: Database maintenance
VACUUM ANALYZE;

# Annually: Review logs and metrics
```

### Monitoring Checklist

- [ ] API response times < 500ms
- [ ] Error rate < 0.1%
- [ ] Analysis completion rate > 95%
- [ ] Database size < 10GB
- [ ] No stuck jobs in queue

---

## Support Resources

- GitHub Issues: Report bugs
- Discussions: Ask questions
- Documentation: Full API reference
- Logs: Always check application logs first

---

## Troubleshooting

### Webhooks not triggering

1. Check if server is publicly accessible
2. Verify webhook URL in GitHub settings
3. Check GitHub webhook delivery logs
4. Verify HMAC secret matches

### Analysis not completing

1. Check ANTHROPIC_API_KEY
2. Monitor database for locks
3. Check job queue status
4. Review error logs

### Frontend can't reach backend

1. Verify CORS headers if needed
2. Check firewall rules
3. Verify API_KEY matches frontend config
4. Test with curl

---

## Next Steps

1. ✅ Deploy backend
2. Deploy frontend
3. Test end-to-end workflow
4. Set up monitoring
5. Configure backups
6. Document runbooks for your team
