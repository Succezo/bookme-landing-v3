# Backend Audit Report
Generated: 2026-09-28

## 1. server.js Overview
- Total lines: ~4600
- Total app routes (use/get/post/put/delete/patch): 248
- Patches required: 26
- Middleware files loaded: 8

## 2. Route Inventory (app.get/app.post/app.put/app.delete)
### Auth-protected routes (have `auth` middleware)
- /api/auth/me
- /api/auth/register
- /api/auth/logout
- /api/auth/revoke-all
- /api/settings
- /api/admins
- /api/admins/:id
- /api/pages
- /api/pages/:id
- /api/pages/:id/qrcode
- /api/pages/:id/theme
- /api/pages/:pageId/sections
- /api/pages/:pageId/services
- /api/pages/:pageId/availability
- /api/pages/:pageId/bookings
- /api/pages/:pageId/chats
- /api/pages/:pageId/whatsapp
- /api/pages/:pageId/widget
- /api/pages/:pageId/analytics
- /api/pages/:pageId/analytics
- /api/pages/:id/qrcode
- /api/dashboard/stats
- /api/crm/* routes (many)
- /api/seo/*
- All route files under routes/ (ecommerce, crm, seo, social, etc.)

### Routes WITHOUT auth (potential security issues)
- /api/setup/status — OK (public status)
- /api/setup — GATED (checks admin count, returns 403 if exists)
- /api/auth/login — OK (public, rate-limited)
- /api/auth/forgot-password — OK (public, uniform response)
- /api/auth/reset-password — OK (public, token-based)
- /api/auth/verify-email — OK (public, token-based)
- /api/health — OK (minimal info, no auth needed)
- /api/public/* — OK (public booking endpoints)
- /:slug — OK (public landing pages)
- /robots.txt — OK (public)
- /sitemap.xml — OK (redirect)
- /api/media — MISSING auth (should have auth)
- /api/pages/:pageId/chats/start — MISSING auth (line 1616)
- /api/pages/:pageId/widget — MISSING auth (line 1690)
- /api/pages/from-template — has auth
- /api/pages/import — MISSING auth check
- /api/pages/:pageId/export — MISSING auth check
- /api/pages/:pageId/versions/* — MISSING auth check
- /api/pages/:pageId/domains — MISSING auth check

## 3. Database Queries
### Prepared statements (hot paths)
- bookings: WHERE page_id, date — needs idx_bookings_page_date
- sections: WHERE page_id ORDER sort_order — needs idx_sections_page_order
- services: WHERE page_id ORDER sort_order — needs idx_services_page_order
- availability: WHERE page_id, day_of_week — needs idx_availability_page_day
- submissions: WHERE page_id — needs idx_submissions_page_date
- chats: WHERE page_id, status — needs idx_chats_page_status
- chat_messages: WHERE chat_id — needs idx_chat_msgs_chat_time
- media: WHERE page_id, category — needs idx_media_page_category
- widget_settings: WHERE page_id — has UNIQUE constraint (indexed)
- audit_log: WHERE admin_id — needs idx_audit_admin_time

### N+1 patterns
- Page load: 6+ sequential queries per page render
- Dashboard stats: loops over pages calling sub-queries
- Booking list: fetches page then services then availability separately

## 4. Patches Analysis
- Total patch files: 73
- Wired up in server.js: 26
- Dead/unused: 47 (loaded but never mounted or not required)
- Patches with schema strings: crm-suite, crm-enhancements, crm-ultimate, crm-360, integrations-hub, ai-features, notification-engine, workflows, enhancement-layer, form-wizard, enhanced-meetings, staff-management, invoice-system, survey-feedback, ab-testing, notification-preferences, client-portal, microsoft-365, public-endpoints, team-invitations, maintenance-mode, campaigns, stripe-portal, backup-management, integrations-api, landing-page-engine, api-integrations, ecommerce-suite, google-business, mobile-api, performance-security-suite, security-hardening, security-enhancements, omnichannel-hub, omnichannel-communication, webhook-retry-engine, etc.

## 5. Concurrency & Transaction Analysis
- db.transaction() used in public-endpoints.js booking flow (GOOD)
- No transaction wrapping for multi-table page creation (page+sections+services+availability)
- No transaction wrapping for section updates that affect multiple rows
- pageHtmlCache is a plain Map — no locking (acceptable for single-process)
- In-memory token blacklist — Map with auto-expiry (acceptable for single-process)

## 6. Security Issues Summary
### Already Fixed
- P0-1: Booking race condition (mutex + idempotency)
- P0-2: Unauthenticated register (auth middleware added)
- P1-1: IDOR (requireOwnership middleware added)
- P1-2: Soft-delete auth (admin role check)
- P1-3: XSS in sections (sanitization in SectionEditor)
- P1-4: Settings whitelist (ALLOWED_MUTABLE_SETTINGS)
- P1-5: Role escalation prevention
- P2-1: Email enumeration (uniform response)
- P2-2: Path traversal (removed path from response)
- P2-3: Unsanitized booking inputs
- P2-4: PII exposure in booking response
- P2-6: Unauthenticated OAuth routes
- P3-1..4: Various low-severity fixes

### Still Needs Work
- Global error handler (only in public-endpoints.js, not in patches)
- Request validation in many route files (all return stubs, but no schema validation)
- No rate limiting on public booking endpoints (slots, book, cancel)
- No CORS origin whitelist (currently `origin: true`)
- Stack traces could leak in production error responses
- No request body size limit on non-upload routes (50MB JSON limit is too high)
- Webhook routes accept unverified payloads (scaffold added, needs wiring)
- audit() function is a stub — needs DB wiring
- Settings cache TTL is 60s — OK but could be event-driven
- No health check for DB connectivity
- No graceful shutdown handler
- No request timeout middleware
- No memory usage monitoring
- Patch loading errors are swallowed silently
- No circuit breaker for external API calls (nodemailer, axios)
