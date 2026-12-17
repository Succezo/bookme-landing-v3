# PostgreSQL migration runtime (development)

This is the PostgreSQL public booking slice, not a replacement for every legacy API yet. The main `backend/server.js` still uses SQLite. Do not point it at production as a complete application.

## Commands

From the repository root on Windows, `npm run test:postgres` creates a fresh password-protected local PostgreSQL cluster on loopback port 55432, runs the integration test, and stops it. It requires installed `initdb` and `pg_ctl` on PATH. It does not connect to an existing cluster or erase one. Stopped temporary clusters remain under the OS temporary directory for diagnosis; password files are removed.

For a separately provisioned development database, set `DATABASE_URL` securely in the environment. From `backend`, run `npm run db:migrate`, then `npm run dev:postgres`. Migrations are explicit and transactionally recorded with checksums. A changed applied migration fails rather than silently replacing it. The first migration requires permission to install the `btree_gist` extension. The server listens on loopback port 3103 by default; `PORT` overrides it.

The migration creates schema only, with no demo users or pages. Provisioning/admin APIs and import tooling are still pending. The integration test creates only disposable fixtures.

## Current routes

- GET `/api/health` (reports PostgreSQL and the limited public-booking scope)
- GET `/api/public/:pageId` and `/api/public/:pageId/slots`
- POST `/api/public/:pageId/book`, including idempotency header and reschedule token
- GET `/api/public/booking/:token`
- POST `/api/public/booking/:token/cancel` and `/reschedule`

Page IDs and slugs are accepted. CRM contacts are scoped to page owner and deduplicated by email. An exclusion constraint prevents overlapping confirmed bookings even with multiple server processes. App transactions serialize changes per page. Appointment dates/times are interpreted in the page's IANA timezone.

Booking, contact and email intent commit atomically. HTTP success reports email as pending. The worker sends only when SMTP is configured, uses bounded retries, and preserves per-booking event order. SMTP delivery is at least once: a crash after SMTP acceptance but before database commit can cause a duplicate email. Real provider delivery is not verified.

## Remaining release gates

Admin authentication/authorization, other feature APIs, UI browser verification, SQLite import/cutover and restore rehearsal, dependency audit remediation, root workspace lockfile reconciliation, rate limiting/abuse controls, representative load and operating environment remain incomplete. Local PostgreSQL tools are 18.4; production target is supported PostgreSQL 18.6.

Authoritative scope and evidence: [migration task](../../docs/tasks/postgresql-migration.md).
