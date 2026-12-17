# Verification status — 2026-09-25

The application is partially repaired. It is not ready to be described as fully functional or production-ready.

## Verified

- Production frontend build passes (1,242 modules). The main JavaScript bundle remains large (~2.32 MB uncompressed).
- `npm test` parses 327 JavaScript/JSX source files and passes the booking lifecycle test and three transactional email tests.
- Booking regression coverage includes published-page lookup, validation, availability, overlapping-slot rejection, rescheduling, cancellation, and blackouts, using Express and the actual SQLite schema.
- Email tests use an injected transport: configured delivery, rejected recipients, transport failure, and missing configuration. No live email delivery was tested.
- Local API smoke check passes: login, authorization, setup persistence, page creation/edit/publishing, public page lookup, CRM contact create/update/search/delete, and dashboard/bookings/forms/staff/invoice/notification list endpoints.
- A browser-style HTTP request to `/login` returns 200 after correcting the public-slug fallback and request-header false positive.

## Changes in the latest pass

- Corrected the reminder job's invalid database column reference; failures are caught, cancelled bookings are excluded, and reminders are marked sent only after successful delivery.
- Unified server email delivery with the transactional mailer.
- Corrected CRM `datetime("now")` SQL expressions to `CURRENT_TIMESTAMP`.
- Corrected webhook retry lookup to use the delivery's stored method.
- Corrected WebSocket client collection references and removed a server-side `window` reference.
- Scoped persistent per-user rate-limit storage to the configured app data directory.
- Added JSON API error responses without exposing database stack traces.
- Repaired section-editor JSON validation and save retry behavior.
- Replaced placeholder test scripts and brace-counting checks with executable regression tests and actual parsing.
- Made CRM default seeding idempotent and restricted sample deals to explicit demo mode.

## Remaining work

Startup still reports schema conflicts in sales-marketing, public-api, api-integrations, communication-hub, calendar-scheduling, ai-automation, ecommerce-suite, marketing-automation, customer-pipeline, performance-security-suite, advanced-scheduler, and analytics-dashboard. These modules reuse table names with incompatible column definitions. Each needs explicit schema reconciliation and CRUD tests; successful boot or route registration is insufficient.

Compliance and landing-page-engine modules still use invalid host-module discovery and skip initialization. Before enabling them, route authorization and destructive operations need review; several routes lack explicit auth middleware.

Advanced page-editor component contracts, placeholder screens, staff assignment, two-factor authentication, booking-to-CRM synchronization, and live integration flows remain unverified or incomplete. Provider configuration is required for SMTP, payment, calendar, messaging, and other external services.

The final browser automation pass was blocked by the browser tool's navigation policy after the old test server stopped. HTTP checks passed, but full visual/end-to-end browser verification is not complete.

## Running checks

Install frontend and backend dependencies, then run `npm test` and `npm run build` from the repository root.

`scripts/smoke-api.cjs` is an integration check for the isolated local test server. It expects the disposable test account created during this repair session and is not suitable for a production database. Set `TEST_BASE_URL` to that server's URL. It creates and deletes synthetic pages and contacts and updates setup data; failed runs can leave synthetic records.

No Git repository was present, so no commit or pull request was created.
