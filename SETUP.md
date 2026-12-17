# BookMe Landing Platform — Setup Guide

Complete walkthrough from first login to a live, production-ready platform.

## Table of Contents

- [Installation](#installation)
- [Environment Variables](#environment-variables)
- [First Login & Setup Wizard](#first-login--setup-wizard)
- [Configure Email](#configure-email)
- [Connect WhatsApp](#connect-whatsapp)
- [Set Up Payments](#set-up-payments)
- [Create Your First Page](#create-your-first-page)
- [Using the Admin Panel](#using-the-admin-panel)
- [Reset Admin Password](#reset-admin-password)
- [Troubleshooting](#troubleshooting)

## Installation

### Option A: Script (fastest)

```bash
bash easy-setup.sh
```

This runs the full installer — installs dependencies, creates `.env`, starts the server.

### Option B: Manual

```bash
# 1. Install backend
cd backend
npm install

# 2. Install frontend
cd ../frontend
npm install

# 3. Create backend config
cd ../backend
cp .env.example .env

# 4. Generate a JWT secret (REQUIRED)
# Paste the output into backend/.env as JWT_SECRET=
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# 5. Start
# Terminal 1:
cd backend && npm start

# Terminal 2:
cd frontend && npm run dev
```

### Option C: Docker

```bash
docker-compose up -d
```

Add `JWT_SECRET` as an environment variable in `docker-compose.yml` (see file for details).

## Environment Variables

All environment variables live in two files:

| File | Purpose |
|------|---------|
| `backend/.env` | Server config, API keys, database path |
| `frontend/.env` | Frontend build config, analytics IDs |

Full descriptions are in the `.env.example` files in each folder.

### Required Variables

```env
# backend/.env — this one is mandatory
JWT_SECRET=<long-random-string>
```

Generate with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Recommended Variables

```env
# backend/.env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM_EMAIL=noreply@yourdomain.com

# frontend/.env — Microsoft Clarity (free analytics + session replay)
VITE_CLARITY_PROJECT_ID=<your-id-from-clarity.microsoft.com>
```

Get a Clarity ID:
1. Go to https://clarity.microsoft.com
2. Create a new project for your domain
3. Copy the numeric Project ID from project settings
4. Paste it into `frontend/.env`

Clarity will then automatically track every page view, route change, login, logout, booking submission, and module view across the entire platform.

### Optional Variables

| Variable | Purpose |
|----------|---------|
| `WA_API_URL / WA_PHONE_ID / WA_TOKEN` | WhatsApp Business Cloud API |
| `GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET` | Google Meet integration |
| `STRIPE_SECRET_KEY` | Stripe payments |
| `VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY` | Web Push notifications (generate: `npx web-push generate-vapid-keys`) |
| `MS_TENANT_ID / MS_CLIENT_ID / MS_CLIENT_SECRET` | Microsoft 365 / Teams |
| `S3_BUCKET / S3_ACCESS_KEY / S3_SECRET_KEY` | AWS S3 file storage |
| `GCS_BUCKET / GOOGLE_APPLICATION_CREDENTIALS` | Google Cloud Storage |
| `VITE_GA4_MEASUREMENT_ID` | Google Analytics 4 |
| `ALLOWED_ORIGINS` | CORS whitelist (comma-separated) |
| `NODE_ENV` | Set to `production` for live deployment |

## First Login & Setup Wizard

### Step 1 — Get the Default Admin Password

On first start, the backend auto-creates one admin account. The password is
**printed in the backend terminal** — look for this box:

```
┌────────────────────────────────────────────────┐
│  Email:    admin@bookme.local                   │
│  Password: a7F3kQ2x...   ← copy this           │
│  ⚠ Change this password immediately!           │
└────────────────────────────────────────────────┘
```

If you missed it, delete the database and restart to regenerate:
```bash
cd backend
rm data/bookme.db
npm start
```

### Step 2 — Log In

Open `http://localhost:5173/login` (or `http://localhost:3001` in production).

- **Email:** `admin@bookme.local`
- **Password:** (the one shown in the terminal)

Click **Sign In**.

### Step 3 — Complete the Setup Wizard

On first login, the Setup Wizard runs automatically:

1. **Business Info** — enter your business name and timezone
2. **Industry** — pick from 40+ templates (healthcare, real estate, e-commerce, etc.)
   - This auto-configures form fields, booking types, CRM pipeline stages,
     tax rules, and social media templates for your industry
3. **Email** — test your SMTP connection
4. **WhatsApp** — connect your WhatsApp Business account (optional)
5. **Clarity** — if you added `VITE_CLARITY_PROJECT_ID`, analytics start immediately

### Step 4 — Change the Admin Password

> **Do this now.** The auto-generated password is only temporary.

Go to **Settings → Admin Settings** (or **Admin → Admin Users**), find your
admin account, and set a strong password.

## Configure Email

### Gmail

1. Enable 2-factor authentication on your Google account
2. Generate an **App Password** at https://myaccount.google.com/apppasswords
3. Set in `backend/.env`:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM_EMAIL=noreply@yourdomain.com
```

### SendGrid

```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=<your-sendgrid-api-key>
```

### Mailgun

```env
SMTP_HOST=smtp.mailgun.org
SMTP_PORT=587
SMTP_USER=your-mailgun-smtp-user
SMTP_PASS=<your-mailgun-smtp-password>
```

### Test It

In the admin panel: **Settings → Email** → click "Send Test Email".

## Connect WhatsApp

1. Create a WhatsApp Business app at https://developers.facebook.com/apps
2. Get your **Phone Number ID**, **Business Account ID**, and **System User Token**
3. Set in `backend/.env`:

```env
WA_API_URL=https://graph.facebook.com/v17.0
WA_PHONE_ID=your-phone-number-id
WA_BUSINESS_ID=your-whatsapp-business-account-id
WA_TOKEN=your-permanent-system-user-token
WA_VERIFY_TOKEN=choose-a-random-string-here
WA_APP_SECRET=your-app-secret
```

4. Restart the backend
5. Configure the webhook URL: `https://yourdomain.com/api/whatsapp/webhook`
6. In the admin panel: **Settings → WhatsApp** → test the connection

## Set Up Payments

### Stripe

1. Create an account at https://stripe.com
2. Get your **Secret Key** from the Stripe Dashboard → Developers → API Keys
3. Set in `backend/.env`:

```env
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

4. Set the webhook URL in Stripe Dashboard → Developers → Webhooks:
   ```
   https://yourdomain.com/api/stripe/webhook
   ```

5. In the admin panel: **E-Commerce → Settings** → add your Stripe keys

### Razorpay

```env
RAZORPAY_KEY_ID=<your-key-id>
RAZORPAY_KEY_SECRET=<your-key-secret>
```

## Create Your First Page

1. Log in as admin
2. Left sidebar → **Pages** → **Page Templates**
3. Click **+ New Page**
4. Pick a template matching your industry
5. Edit sections — change text, images, colors, buttons
6. Click the **SEO** tab to set the Google search preview
7. Click **Publish**

Your page is now live at:
```
http://localhost:5173/p/{your-page-slug}
```

### Adding Sections

In the page editor:
1. Click **+ Add Section**
2. Choose a section type (Hero, About, Services, Gallery, Contact, etc.)
3. Drag to reorder sections
4. Click each section to edit its content inline
5. Save when done

### Setting Up Booking on a Page

1. Create a **Service** — Bookings → Services → + New Service
2. Set your **Availability** — Bookings → Availability → pick days and hours
3. Add a **Booking Section** to your page — choose "Booking Form" section type
4. Link it to your service
5. Publish — customers can now book from your page

## Using the Admin Panel

### Left Sidebar — All Modules

| Menu Item | What It Does |
|-----------|-------------|
| **Dashboard** | Overview of visitors, bookings, leads, revenue |
| **Pages** | Create and publish landing pages |
| **Sections** | Page building blocks (hero, services, gallery, etc.) |
| **Bookings** | Appointments, availability, time slots |
| **Services** | What customers can book from |
| **Staff** | Team members with schedules and time-off |
| **Leads** | People who submitted your forms |
| **Contacts** | Your CRM contact database |
| **Deals** | Sales pipeline with stages |
| **Tasks** | Assign and track team tasks |
| **Companies** | B2B contact management |
| **E-Commerce** | Products, orders, payments, invoices |
| **Inventory** | Stock tracking and warehouse management |
| **POS** | Point of sale with receipt printing |
| **Social Media** | Post and schedule on 8 platforms |
| **Campaigns** | Email, SMS, WhatsApp broadcasts |
| **Chat** | Live chat widget and bot flows |
| **Omnichannel** | Unified inbox for all communication channels |
| **SEO Suite** | Meta tags, sitemaps, Google Search Console |
| **Analytics** | Page views, conversions, Clarity heatmaps |
| **Notifications** | In-app, email, push, SMS alerts |
| **Workflows** | Visual automation builder |
| **Webhooks** | Custom webhook integrations with retry |
| **Integrations** | Slack, Zapier, QuickBooks, Stripe, etc. |
| **Audit Logs** | Complete action history |
| **Settings** | Configure everything — SMTP, WhatsApp, payments, Clarity |

## Reset Admin Password

If you forgot the admin password:

```bash
cd backend
rm data/bookme.db
npm start
```

This deletes the database and recreates it with a fresh default admin.
**Warning: this deletes all your data.** Export first if needed.

## Microsoft Clarity Tracking

Clarity is automatically configured and starts tracking as soon as you add
`VITE_CLARITY_PROJECT_ID` to `frontend/.env` and restart the frontend.

**What Clarity tracks automatically:**
- Every page view and route change
- Login and logout events (with user email and role)
- Booking submissions
- Dashboard, CRM, Analytics, and Settings views

**Where Clarity data lives:**
- Heatmaps, session replays, and insights: https://clarity.microsoft.com
- No data is stored locally — all Clarity data is in your Microsoft account

**Technical files:**
- Clarity loader: `frontend/src/MicrosoftClarity.jsx`
- Route tracker: `frontend/src/ClarityRouteTracker.jsx`
- Utilities: `frontend/src/utils/clarity.js`
- Hooks: `frontend/src/hooks/useClarityPage.js`, `frontend/src/hooks/useAnalyticsTracker.js`

## Troubleshooting

### "Port 3001 already in use"

```bash
# Change port in backend/.env
PORT=3002
```

### "JWT_SECRET is required"

Your `backend/.env` file is missing or incomplete. Copy from `.env.example`.

### "Cannot connect to database"

Make sure the `backend/data/` folder exists and is writable:

```bash
cd backend
mkdir -p data
npm start
```

### "Admin password not showing in terminal"

Delete the DB to force regeneration:
```bash
cd backend
rm data/bookme.db
npm start
```

### Frontend shows a blank page

Check the browser console for errors. Common causes:
- Backend not running on the expected port
- `VITE_API_URL` pointing to the wrong address
- Missing `VITE_CLARITY_PROJECT_ID` (should be empty string, not the literal text)

### WhatsApp messages not sending

1. Verify `WA_TOKEN` is a **permanent** system user token (not a temporary one)
2. Check `WA_VERIFY_TOKEN` matches what's set in your Meta app webhook config
3. Ensure your WhatsApp Business Account is verified

### Emails not sending

1. For Gmail: use an App Password, not your regular password
2. Check SMTP settings in `backend/.env`
3. Test from the admin panel: Settings → Email → "Send Test Email"
4. Check the backend terminal for SMTP error messages

## Further Reading

- [README.md](README.md) — full feature list, architecture, module map
- [DEPLOYMENT.md](DEPLOYMENT.md) — VPS, Docker, cPanel, cloud deployment
- [HARDENING_REPORT.md](HARDENING_REPORT.md) — security and performance changes
- [docs/API.md](docs/API.md) — REST API reference
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — system architecture deep-dive
- [INTEGRATIONS.md](INTEGRATIONS.md) — all third-party integrations
