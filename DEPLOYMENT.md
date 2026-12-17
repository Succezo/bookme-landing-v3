# BookMe Landing Platform — Deployment Guide

Deploy the platform to a VPS, Docker, or any cloud provider. The backend listens on port 3001.

## Table of Contents

- [Quick Deploy](#quick-deploy)
- [Environment Setup](#environment-setup)
- [VPS (Ubuntu/Debian)](#vps-ubuntudebian)
- [Docker](#docker)
- [Docker Compose](#docker-compose)
- [Cloud Providers](#cloud-providers)
- [Shared Hosting (cPanel)](#shared-hosting-cpanel)
- [Nginx Reverse Proxy](#nginx-reverse-proxy)
- [HTTPS with Let's Encrypt](#https-with-lets-encrypt)
- [Backups](#backups)
- [Updating](#updating)
- [Production Checklist](#production-checklist)

## Quick Deploy

```bash
# 1. Upload files to /var/www/bookme-landing/
# 2. Install
cd /var/www/bookme-landing
bash easy-setup.sh

# 3. Run as service
pm2 start server.js --name bookme
pm2 save && pm2 startup
```

Visit `http://YOUR_SERVER_IP:3001` to confirm.

## Environment Setup

Every production deployment needs two config files:

### Backend — `backend/.env`

```env
# REQUIRED
PORT=3001
NODE_ENV=production
JWT_SECRET=<generate-with: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))">

# SMTP (for email notifications)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM_EMAIL=noreply@yourdomain.com

# CORS — your production frontend domain
ALLOWED_ORIGINS=https://yourdomain.com

# WhatsApp (optional)
WA_API_URL=https://graph.facebook.com/v17.0
WA_PHONE_ID=<your-phone-id>
WA_TOKEN=<your-token>

# Clarity (recommended — free analytics)
VITE_CLARITY_PROJECT_ID=<your-id>
```

### Frontend — `frontend/.env`

```env
VITE_API_URL=https://yourdomain.com/api
VITE_CLARITY_PROJECT_ID=<your-id>
VITE_GA4_MEASUREMENT_ID=<your-id>
```

Full `.env.example` files with all variables are in `backend/.env.example` and `frontend/.env.example`.

## VPS (Ubuntu/Debian)

### Step 1: Server Setup

```bash
ssh root@YOUR_SERVER_IP

# Update system
apt update && apt upgrade -y

# Install Node.js 22
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
apt install -y nodejs

# Install PM2 (process manager)
npm install -g pm2

# Install nginx
apt install -y nginx
```

### Step 2: Upload and Install

```bash
mkdir -p /var/www/bookme-landing
cd /var/www/bookme-landing

# Upload files (git clone, scp, or FTP)
git clone <your-repo> .

# Install dependencies
cd backend && npm install --production
cd ../frontend && npm install && npm run build

# Copy env files
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# Edit with your real values
nano backend/.env
nano frontend/.env
```

### Step 3: Start the Backend

```bash
pm2 start backend/server.js --name bookme
pm2 save
pm2 startup
```

### Step 4: Configure Nginx

See [Nginx Reverse Proxy](#nginx-reverse-proxy) below.

### Step 5: HTTPS

See [HTTPS with Let's Encrypt](#https-with-lets-encrypt) below.

## Docker

### Build and Run

```bash
# Build
docker build -t bookme-landing ./backend

# Run
docker run -d \
  --name bookme \
  -p 3001:3001 \
  -v $(pwd)/backend/data:/app/data \
  -e JWT_SECRET=<your-secret> \
  -e NODE_ENV=production \
  -e SMTP_HOST=smtp.gmail.com \
  -e SMTP_USER=your-email@gmail.com \
  -e SMTP_PASS=your-app-password \
  bookme-landing:latest
```

### Frontend

Build the frontend separately and serve the `dist/` folder with nginx or any static file server.

## Docker Compose

See `docker-compose.yml` in the project root. It runs the backend with a volume for persistent data and a healthcheck.

```bash
docker-compose up -d
```

Make sure to set `JWT_SECRET` either in the compose file or as an environment variable before running.

## Cloud Providers

### Any Cloud VM (AWS, GCP, Azure, DigitalOcean, Hetzner)

All cloud providers follow the same steps:

1. Launch a Linux VM (Ubuntu 22.04+, 2 CPU / 4 GB minimum)
2. SSH into it
3. Follow the [VPS (Ubuntu/Debian)](#vps-ubuntudebian) steps above
4. Open ports 80 and 443 in the cloud firewall/security group
5. Run `certbot --nginx` for HTTPS

### GCP Quick Start

```bash
gcloud compute instances create bookme \
  --image-family=ubuntu-2204-lts \
  --image-project=ubuntu-os-cloud \
  --machine-type=e2-medium \
  --zone=us-central1-a \
  --tags=http-server,https-server
```

### AWS EC2 Quick Start

```bash
# After SSH:
# Follow VPS steps above
# Add inbound rules: 22, 80, 443 in the EC2 Security Group
```

### Azure Quick Start

```bash
az vm create \
  --resource-group myResourceGroup \
  --name bookme \
  --image UbuntuLTS \
  --size Standard_B2s \
  --admin-username ubuntu \
  --generate-ssh-keys
```

## Shared Hosting (cPanel)

1. Upload all files via FTP to `public_html/bookme-landing/`
2. SSH into the server
3. Run `bash install.sh`
4. Set up a Node.js app in cPanel pointing to `backend/server.js`
5. Configure the domain to proxy to port 3001

## Nginx Reverse Proxy

### Basic Config

Create `/etc/nginx/sites-available/bookme`:

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    # Allow larger uploads
    client_max_body_size 10M;

    # Backend API
    location /api/ {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Frontend (if serving built files)
    location / {
        root /var/www/bookme-landing/frontend/dist;
        try_files $uri /index.html;
    }
}
```

Enable and reload:

```bash
ln -sf /etc/nginx/sites-available/bookme /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
```

## HTTPS with Let's Encrypt

```bash
# Install certbot
apt install -y certbot python3-certbot-nginx

# Get certificate (auto-configures nginx)
certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Cert auto-renews — verify with:
certbot renew --dry-run
```

After this, your site is live at `https://yourdomain.com`.

## Backups

### Manual Backup

```bash
cd /var/www/bookme-landing
cp backend/data/bookme.db backups/bookme-$(date +%Y%m%d).db
```

### Automated Daily Backup (cron)

```bash
# Edit crontab
crontab -e

# Add this line — backs up at 2 AM every day
0 2 * * * cd /var/www/bookme-landing && cp backend/data/bookme.db backups/daily-$(date +\%Y\%m\%d).db
```

### Restore

```bash
pm2 stop bookme
cp backups/bookme-20250922.db backend/data/bookme.db
pm2 start bookme
```

## Updating

```bash
cd /var/www/bookme-landing
git pull origin main
cd backend && npm install --production
cd ../frontend && npm install && npm run build
pm2 restart bookme
```

## Production Checklist

Before going live, verify:

- [ ] `backend/.env` has a real `JWT_SECRET` (not the placeholder)
- [ ] `backend/.env` has `NODE_ENV=production`
- [ ] `backend/.env` has correct `ALLOWED_ORIGINS` (your production domain)
- [ ] `backend/.env` has `SMTP_*` values configured (for email notifications)
- [ ] `frontend/.env` has `VITE_API_URL` set to your production API URL
- [ ] `frontend/.env` has `VITE_CLARITY_PROJECT_ID` set (optional but recommended)
- [ ] Admin password has been changed from the default
- [ ] Nginx reverse proxy is configured
- [ ] HTTPS is enabled with Let's Encrypt
- [ ] Firewall allows only ports 80, 443, and 22
- [ ] Daily backups are scheduled
- [ ] PM2 is running: `pm2 list` shows `bookme` as online
- [ ] Health check passes: `curl https://yourdomain.com/api/health` returns `{"status":"ok"}`
- [ ] Hardening tests pass: `cd backend && node tests/validate.js` (expect 40/40)
