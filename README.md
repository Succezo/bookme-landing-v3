# BookMe Landing Platform

> **The complete business platform — landing pages, bookings, WhatsApp, CRM, e-commerce — in one self-hosted app.**
>
> **Version:** v2.1 (Hardened)
> **Stack:** Node.js 22 · Express · SQLite · React 19 · Vite 6 · Tailwind CSS 3
> **Deploy:** Local · Docker · VPS · AWS/GCP/Azure · cPanel
> **License:** Proprietary

---

## 🚀 New User? Start Here

If this is your **first time** using the platform, read these in order:

1. **[QUICKSTART.md](QUICKSTART.md)** — Get it running in 5 minutes
2. **[USER-MANUAL.md](USER-MANUAL.md)** — Complete guide for non-technical users
3. **[REFERENCE-CARD.md](REFERENCE-CARD.md)** — Daily-use cheat sheet
4. **[SETUP.md](SETUP.md)** — Detailed setup walkthrough
5. **[SECURITY.md](SECURITY.md)** — Security best practices before going live

For developers: see **[API-REFERENCE.md](API-REFERENCE.md)** and **[docs/API.md](docs/API.md)**.

---

## ✨ What You Get

A complete business platform with:

- 🎨 **Landing Page Builder** — 50+ section types, drag-and-drop, 40 industry templates
- 📅 **Smart Booking** — calendar slots, staff, availability, customer portal, payments
- 💬 **WhatsApp Cloud API** — templates, flows, contacts, QR codes, broadcasts
- 📊 **CRM 360°** — contacts, deals, pipeline, lead scoring, CLV, churn prediction
- 🛒 **E-Commerce** — products, cart, payments, GST, invoices, shipping
- 📱 **Social Media Hub** — post to 8 platforms from one inbox
- 📣 **Marketing Automation** — email, SMS, WhatsApp, push, drip campaigns
- 📈 **Microsoft Clarity** — session replay and heatmaps auto-tracked on every page
- 🔐 **Security Hardened** — circuit breakers, rate limits, XSS escaping, IDOR protection

**Built-in features:**
- 233 REST API endpoints
- 75 modular feature plugins (patches)
- 71 React components
- Real-time WebSocket updates
- Microsoft Clarity auto-tracking
- PWA support (install as an app)
- Multi-language ready

---

## 📑 Documentation Library

### For End Users (Non-Technical)

| Document | What It Covers |
|----------|----------------|
| **[QUICKSTART.md](QUICKSTART.md)** | 5-minute install and login |
| **[USER-MANUAL.md](USER-MANUAL.md)** | Complete walkthrough of every feature |
| **[REFERENCE-CARD.md](REFERENCE-CARD.md)** | Daily-use cheat sheet |
| **[FEATURES.md](FEATURES.md)** | Complete feature inventory |

### For Setup & Operations

| Document | What It Covers |
|----------|----------------|
| **[SETUP.md](SETUP.md)** | Step-by-step setup with screenshots |
| **[DEPLOYMENT.md](DEPLOYMENT.md)** | VPS, Docker, cPanel, cloud deployment |
| **[DEPLOY.md](DEPLOY.md)** | Alternative deployment guide |
| **[deploy/setup-server.sh](deploy/setup-server.sh)** | Automated server provisioning |
| **[SECURITY.md](SECURITY.md)** | Security checklist and hardening |
| **[HARDENING_REPORT.md](HARDENING_REPORT.md)** | Built-in hardening details |
| **[SECURITY_AUDIT.md](SECURITY_AUDIT.md)** | Security audit findings |

### For Developers

| Document | What It Covers |
|----------|----------------|
| **[API-REFERENCE.md](API-REFERENCE.md)** | REST API cheat sheet |
| **[docs/API.md](docs/API.md)** | Full API reference (1200+ lines) |
| **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** | System architecture deep-dive |
| **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)** | Deployment technical guide |
| **[INTEGRATIONS.md](INTEGRATIONS.md)** | All third-party integrations |

### For Reviewers

| Document | What It Covers |
|----------|----------------|
| **[AUDIT.md](AUDIT.md)** | Top-level audit |
| **[AUDIT-REPORT.md](AUDIT-REPORT.md)** | Detailed audit findings |
| **[QUALITY-AUDIT.md](QUALITY-AUDIT.md)** | Quality verification |
| **[QUALITY-VERIFICATION.md](QUALITY-VERIFICATION.md)** | Quality checklist |
| **[GAP-ANALYSIS.md](GAP-ANALYSIS.md)** | Gap analysis |
| **[GAP-FIXES.md](GAP-FIXES.md)** | Gap fixes applied |

---

## 🏃 Fastest Path to Running

### Option 1: One Command (Local)

```bash
git clone <repo-url> bookme-landing
cd bookme-landing
bash easy-setup.sh
```

### Option 2: Production Server (VPS)

```bash
# After uploading files to your server:
cd /path/to/bookme-landing
sudo bash deploy/setup-server.sh --domain=yourdomain.com --email=admin@yourdomain.com
```

### Option 3: Docker

```bash
cp .env.example .env
# Edit JWT_SECRET
docker-compose up -d
```

After install:
- Server URL: `http://your-server-ip:3001`
- First login credentials are **printed in the terminal** (look for the box)
- Default email: `admin@bookme.local`

---

## 📋 Prerequisites

| Requirement | Minimum | Recommended |
|-------------|---------|-------------|
| Node.js | 22.x | 22 LTS |
| RAM | 2 GB | 4 GB |
| CPU | 1 core | 2 cores |
| Disk | 20 GB | 50 GB SSD |
| OS | Linux/macOS/Windows | Ubuntu 22.04 LTS |

Verify Node: `node --version` (must show v22+).

---

## 🔧 Configuration (Required First-Time)

Create `backend/.env` from the example:

```bash
cd backend
cp .env.example .env
nano .env
```

**Set these required values:**

```env
JWT_SECRET=<generate-with: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))">
NODE_ENV=production
PORT=3001
APP_URL=https://yourdomain.com
```

Generate your secret:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

**Recommended (optional but valuable):**

```env
# Email
SMTP_HOST=smtp.gmail.com
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# Analytics (free)
VITE_CLARITY_PROJECT_ID=<from-clarity.microsoft.com>

# WhatsApp (optional)
WA_API_URL=https://graph.facebook.com/v17.0
WA_PHONE_ID=<your-phone-id>
WA_TOKEN=<your-token>
```

Full `.env.example` files explain every variable.

---

## 🎯 First Login

1. Open `http://localhost:3001/login` (or your domain)
2. Use credentials printed in the terminal
3. The **Setup Wizard** appears automatically
4. Follow it: business info → industry → email → WhatsApp → finish
5. **Change your password immediately** (Settings → Admin Settings)

---

## 📦 Project Structure

```
bookme-landing/
├── backend/                  (Node.js API server)
│   ├── server.js            (233 route definitions)
│   ├── patches/             (75 modular feature plugins)
│   ├── routes/              (route handlers)
│   ├── middlewares/         (auth, security, rate limit)
│   ├── migrations/          (database schema)
│   └── data/                (SQLite database + uploads)
├── frontend/                (React 19 SPA)
│   ├── src/
│   │   ├── App.jsx         (main router)
│   │   ├── components-*.jsx (71 feature components)
│   │   ├── hooks/, utils/, i18n.js
│   ├── index.html
│   └── vite.config.js
├── deploy/
│   ├── nginx.conf          (production nginx config)
│   ├── setup-server.sh     (auto server setup)
│   ├── setup-ssl.sh        (Let's Encrypt helper)
│   └── grafana/, prometheus.yml (monitoring)
├── docs/                   (detailed developer docs)
├── docker-compose.yml
├── .env.example
├── package.json
│
├── QUICKSTART.md           (5-min quick install)
├── USER-MANUAL.md          (end-user guide)
├── REFERENCE-CARD.md       (daily cheat sheet)
├── SETUP.md                (detailed setup)
├── DEPLOYMENT.md           (production deployment)
├── SECURITY.md             (security guide)
├── API-REFERENCE.md        (API cheat sheet)
├── FEATURES.md             (feature inventory)
└── README.md               (this file)
```

---

## 🛠️ Common Commands

```bash
# Install
cd backend && npm install
cd ../frontend && npm install

# Develop
cd backend && npm start                  # Backend on :3001
cd frontend && npm run dev               # Frontend on :5173

# Production build
cd frontend && npm run build

# Production server (PM2)
pm2 start backend/server.js --name bookme
pm2 save && pm2 startup
pm2 logs bookme
pm2 restart bookme

# Backup
cp backend/data/bookme.db backups/backup-$(date +%Y%m%d).db

# Verify
cd backend && node tests/validate.js    # Run 40+ hardening tests

# Reset (loses all data!)
rm backend/data/bookme.db && cd backend && npm start
```

---

## 🐳 Docker Quick Start

```bash
# Create env file
cp .env.example .env
nano .env  # Set JWT_SECRET

# Build and run
docker-compose up -d

# View logs
docker-compose logs -f

# Stop
docker-compose down
```

---

## 🆘 Need Help?

| Problem | Solution |
|---------|----------|
| Can't log in | Check terminal for the auto-generated password |
| Port 3001 in use | Change `PORT` in `backend/.env` |
| Email not sending | Use App Password for Gmail |
| Frontend blank | Check `VITE_API_URL` in `frontend/.env` |
| WhatsApp errors | Verify permanent system user token |
| Performance slow | Add more RAM, enable swap |

Full troubleshooting: [USER-MANUAL.md → Troubleshooting](USER-MANUAL.md#19-faq--troubleshooting)

---

## 📜 License

Proprietary — see LICENSE file.

---

## 🗂️ Quick File Index

| Want to... | Read this |
|-----------|----------|
| Install it | [QUICKSTART.md](QUICKSTART.md) |
| Learn the UI | [USER-MANUAL.md](USER-MANUAL.md) |
| Deploy to production | [DEPLOYMENT.md](DEPLOYMENT.md) |
| Secure it | [SECURITY.md](SECURITY.md) |
| Use the API | [API-REFERENCE.md](API-REFERENCE.md) |
| Understand the code | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| Set up integrations | [INTEGRATIONS.md](INTEGRATIONS.md) |
| See all features | [FEATURES.md](FEATURES.md) |
| Quick lookup | [REFERENCE-CARD.md](REFERENCE-CARD.md) |
