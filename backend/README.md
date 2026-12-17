# BookMe Landing Platform — Backend

The Express + SQLite backend for the BookMe Landing Platform. Provides 50+ route modules,
70+ routes, and a patch-based feature system.

## Folder Structure

```
backend/
├── server.js                  # Main entry point (4623 lines, 70+ routes)
├── package.json
├── .env.example               # Environment template
├── .env                       # Environment (create from .env.example)
├── data/                      # SQLite DB and uploads (created on first run)
├── routes/                    # Route modules organized by domain
│   ├── core/       (auth, bookings, forms, pages, uploads)
│   ├── crm/        (contacts, deals, tasks, companies, pipelines)
│   ├── social/     (platforms, accounts, posts, campaigns, analytics)
│   ├── ecommerce/  (products, orders, cart, payments, shipping)
│   ├── seo/        (meta, keywords, sitemaps, backlinks, console)
│   ├── industry/   (templates, inventory, pos, booking-types)
│   ├── pharma/     (drugs, prescriptions, batches, interactions)
│   ├── analytics/  (events, reports, pipelines, heatmaps, kpis)
│   ├── integrations/ (webhooks, oauth, third-party)
│   ├── auth/       (jwt, sessions, password-reset)
│   └── marketplace/ (vendors, commissions, payouts)
├── patches/                   # 60+ feature modules (auto-loaded)
│   ├── landing-page-engine.js
│   ├── public-endpoints.js
│   ├── booking-enhancements.js
│   ├── crm-system.js
│   ├── ecommerce-full-suite.js
│   ├── ... (60 more)
│   └── security-hardening.js
├── middlewares/               # Express middleware
│   ├── auth.js
│   ├── rateLimit.js
│   ├── cors.js
│   ├── csrf.js
│   ├── security.js
│   ├── upload.js
│   ├── userRateLimit.js
│   ├── errorHandler.js        # Global error handler (no stack leaks)
│   ├── circuitBreaker.js      # Circuit breaker for external APIs
│   ├── timeout.js             # Request timeout enforcement
│   ├── cors.js                # Origin whitelist
│   ├── validate.js            # Schema-based validation
│   ├── correlation.js         # Request ID tagging
│   └── logging.js             # Structured request logging
├── utils/                     # Shared helpers
│   ├── auth.js                # JWT, bcrypt
│   ├── helpers.js             # escapeHtml, escapeJson, escapeAttr
│   ├── validators.js          # Input validation
│   ├── formatters.js
│   └── constants.js
├── lib/                       # Library helpers
│   ├── seo-utils.js           # SEO meta tag generation
│   └── ...
├── public/                    # Static files served at /
│   └── assets/
└── tests/                     # Hardening & integration tests
    ├── validate.js            # 40 static validation tests
    ├── security.test.js       # 27 runtime security tests
    └── run-tests.js           # Test runner
```

## Quick Start

```bash
cd backend
npm install
cp .env.example .env

# Edit .env and set JWT_SECRET (REQUIRED)
nano .env

# Start dev server (auto-port 3001)
npm start

# Run hardening tests
node tests/validate.js
```

## Architecture

### Entry Point

`server.js` is the single entry point. It:
1. Loads environment variables
2. Initializes the SQLite database with 21+ performance indexes
3. Registers all routes from `routes/`
4. Loads and initializes every file in `patches/` (alphabetical order)
5. Sets up the global error handler
6. Binds to port 3001 (or `PORT` env var)

### Patch System

Each file in `patches/` exports an `init(app, db, auth, logAudit, uuid)` function
called automatically on startup. This means:

- Each feature is isolated
- Adding a new feature = create one file in `patches/`
- Removing a feature = delete one file
- No central registry to update

### Middleware Pipeline

```
Request
  → correlation (assigns X-Request-Id)
  → security (XSS headers, CSP)
  → logging (structured access log)
  → cors (origin whitelist check)
  → rateLimit (per-route limiters)
  → body parser (1MB limit)
  → timeout (30s request cap)
  → auth (JWT verification on protected routes)
  → route handler
  → errorHandler (catches and formats errors)
Response
```

### Database

Single SQLite file at `data/bookme.db`. Schema is created from CREATE TABLE statements at startup. After schema, 21+ indexes are added for query performance:

- `idx_pages_published` — public landing page list
- `idx_sections_page_order` — page render (eliminates sort scan)
- `idx_bookings_page_date` — calendar views
- `idx_submissions_page_form` — CRM dashboard
- `idx_contacts_email` — contact lookup
- ... and 16 more

### Caches

Two in-memory caches reduce database load:

| Cache | TTL | Max Size | Invalidated On |
|-------|-----|----------|----------------|
| `settingsCache` | 60 seconds | unbounded | `invalidateSettingsCache()` |
| `pageHtmlCache` | 5 minutes | 500 entries (LRU) | `invalidatePageCache(id)` |

### Circuit Breaker

Wraps external API calls:
- `sendEmailCb` — opens after 3 failures, 60s cooldown
- `sendWhatsAppCb` — same pattern

Prevents cascade failures when SMTP/WhatsApp go down.

## Environment Variables

See `backend/.env.example` for the full list with comments.

| Variable | Required | Default | Notes |
|----------|----------|---------|-------|
| `PORT` | No | 3001 | |
| `NODE_ENV` | No | development | Set to `production` for live |
| `JWT_SECRET` | ✅ Yes | — | Generate: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `APP_URL` | No | http://localhost:3001 | Your public backend URL |
| `FRONTEND_URL` | No | http://localhost:5173 | Your frontend URL |
| `ALLOWED_ORIGINS` | No | http://localhost:5173 | CORS whitelist (comma-separated) |
| `DATABASE_PATH` | No | ./data/bookme.db | |
| `BOOKME_DATA_DIR` | No | ./data | Uploads and DB |
| `SMTP_HOST/PORT/USER/PASS` | No | — | Gmail, SendGrid, Mailgun |
| `WA_API_URL/PHONE_ID/TOKEN` | No | — | WhatsApp Business Cloud API |
| `STRIPE_SECRET_KEY` | No | — | Stripe payments |
| `VAPID_PUBLIC_KEY/PRIVATE_KEY` | No | — | Web Push |
| `VITE_CLARITY_PROJECT_ID` | No | — | Frontend analytics (passed through) |
| `LOG_LEVEL` | No | info | info / warn / error |

## Adding a New Feature

### Option A: New Patch (auto-loaded)

Create `patches/my-feature.js`:

```js
// Pattern: my-feature.js
module.exports = {
  schema: () => ({
    up: `CREATE TABLE IF NOT EXISTS my_table (id TEXT PRIMARY KEY, ...)`,
  }),
  seed: (db) => {
    // Optionally insert default rows
  },
  init: (app, db, auth, logAudit, uuid) => {
    app.get('/api/my-feature', (req, res) => { ... });
    app.post('/api/my-feature', auth, (req, res) => { ... });
  },
};
```

The patch loads automatically next startup.

### Option B: New Route Module

Create `routes/core/my-resource.js`:

```js
const express = require('express');
const router = express.Router();
const { auth } = require('../../middlewares/auth');

router.get('/', auth, (req, res) => { ... });
router.post('/', auth, (req, res) => { ... });

module.exports = router;
```

Then register in `server.js`:
```js
app.use('/api/my-resource', require('./routes/core/my-resource'));
```

## Security Features (v2.1+)

- ✅ Circuit breaker on email/WhatsApp (prevents cascade failures)
- ✅ Request timeout middleware (30s cap)
- ✅ `requireOwnership` middleware (prevents IDOR)
- ✅ 19 XSS escape sites in page renderer
- ✅ Global error handler (no stack traces in production)
- ✅ 1MB JSON body limit (prevents memory exhaustion)
- ✅ CORS origin whitelist (no wildcard)
- ✅ Rate limiters on booking/slot/scrape endpoints
- ✅ Settings mutation whitelist (`ALLOWED_MUTABLE_SETTINGS`)
- ✅ Role escalation prevention
- ✅ Per-user rate limits via `userRateLimit`

See [../HARDENING_REPORT.md](../HARDENING_REPORT.md) for details.

## Testing

```bash
# Static validation (no server needed)
node tests/validate.js

# Runtime integration tests (server must be running on port 3999)
node tests/security.test.js

# Auto-start server + run tests
node tests/run-tests.js
```

Expected: 40/40 passing in static validation.

## Deployment

See [../DEPLOYMENT.md](../DEPLOYMENT.md) for VPS, Docker, cPanel, and cloud setup.

## Debugging

```bash
# View live requests
DEBUG=express:* npm start

# View structured logs
LOG_LEVEL=debug npm start

# Reset admin password
rm data/bookme.db && npm start
```
