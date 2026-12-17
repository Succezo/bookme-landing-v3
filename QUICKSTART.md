# BookMe Landing Platform — Quick Start

Get a full-featured landing page + booking + CRM + e-commerce platform running
in under 5 minutes.

## Prerequisites

- **Node.js 22+** — check with `node --version` at [nodejs.org](https://nodejs.org/)
- A terminal (Terminal on Mac, PowerShell or Git Bash on Windows)
- A browser

## Steps

### 1. Install

```bash
# Backend
cd backend && npm install

# Frontend
cd ../frontend && npm install
```

### 2. Configure

```bash
# Backend
cd backend
cp .env.example .env
```

Edit `backend/.env` and set one required value:

```env
JWT_SECRET=node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Optional: add Microsoft Clarity tracking. Sign up free at [clarity.microsoft.com](https://clarity.microsoft.com), then add to `frontend/.env`:

```env
VITE_CLARITY_PROJECT_ID=your-numeric-project-id
```

### 3. Start

Open **two terminal windows**:

```bash
# Terminal 1 — Backend (port 3001)
cd backend && npm start
```

```bash
# Terminal 2 — Frontend (port 5173)
cd frontend && npm run dev
```

### 4. First Login

The first time the backend starts, it auto-creates the default admin account
and **prints the password in the backend terminal**. Look for:

```
┌────────────────────────────────────────────────┐
│  Email:    admin@bookme.local                   │
│  Password: <random-password-shown-here>        │
│  ⚠ Change this password immediately!           │
└────────────────────────────────────────────────┘
```

Open `http://localhost:5173/login`, sign in with those credentials, and
complete the setup wizard.

### 5. Done

| URL | Purpose |
|-----|---------|
| `http://localhost:5173` | Admin panel (React SPA) |
| `http://localhost:3001/api/health` | Backend health check |
| `http://localhost:3001/setup` | First-time setup wizard |
| `http://localhost:3001/book/{pageId}` | Public booking page |

## Platform Compatibility

| Platform | Command | Time |
|----------|---------|------|
| macOS / Linux / Windows | `bash easy-setup.sh` (if available) | ~5 min |
| Docker | `docker-compose up -d` | ~2 min |
| VPS (Ubuntu) | SSH in, follow manual steps in [DEPLOYMENT.md](DEPLOYMENT.md) | ~15 min |
| Cloud (AWS/GCP/Azure) | Upload, SSH, run installer | ~20 min |
| cPanel | Upload via FTP + SSH, run installer | ~20 min |

## Managing the Server

```bash
# Start (development)
cd backend && npm start

# Start (production with PM2)
pm2 start server.js --name bookme
pm2 save && pm2 startup

# Stop
pm2 stop bookme

# Restart after code changes
pm2 restart bookme

# View logs
pm2 logs bookme
```

## Default Credentials (First Run Only)

| Field | Value |
|-------|-------|
| Email | `admin@bookme.local` |
| Password | Generated randomly on first start — check your terminal |
| Admin role | `admin` (full access) |

> **Change the password immediately after first login.** See [SETUP.md](SETUP.md) for the exact steps.

## What to Do Next

1. **Change password** — Settings → Admin Settings → Change Password
2. **Pick your industry** — the setup wizard auto-configures forms, booking types, CRM stages, and tax rules
3. **Create a landing page** — Page Templates → New Page → choose a template → Publish
4. **Connect WhatsApp** — Settings → Integrations → WhatsApp (optional)
5. **Set up email** — Settings → Email → SMTP settings (optional)

See [SETUP.md](SETUP.md) for the full walkthrough.
