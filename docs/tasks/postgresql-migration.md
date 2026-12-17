# BookMe PostgreSQL migration and completion

State: building. Risk: high. Decision date: 2026-09-28.

## Authoritative stack decision

The user selected option **2** in this conversation: retain React and Node/Express and migrate SQLite storage to PostgreSQL. This selection covers the existing BookMe application and its requested feature completion. It does not authorize production deployment, destructive data changes, or sending external messages.

PostgreSQL 18 is the target supported major (official current patch: 18.6, checked 2026-09-28, https://www.postgresql.org/support/versioning/; supported through 2030-11-14). The local installed server tools are 18.4: suitable for isolated migration development, but patch alignment is a production gate. Node is locally 22.23.2. React/Express/Vite manifest and installed versions disagree; exact application pins remain to be reconciled with existing user changes and compatibility evidence. PostgreSQL driver version will be recorded after registry verification.

No automatic SQLite-to-PostgreSQL query translation or synchronous blocking database bridge will be used. PostgreSQL access is asynchronous, with each transaction owning a checked-out client (https://node-postgres.com/features/transactions). Existing SQLite files remain intact until an explicit, rehearsed cutover.

## Product and scope

Users: business admins, staff, and booking customers. Intended outcome: publish a page, accept and manage bookings, keep CRM records, and deliver transactional notifications. Booking, CRM, and email are the first priority; all existing features remain in scope.

First complete slice: published page/service lookup, availability, create/reschedule/cancel booking, atomic contact association, durable notification intent, and truthful UI states. Preserve current public route shapes and booking token links. Validate authorization separately for administrative operations.

Assumptions: isolated local development, no permission to migrate a live database, no live provider delivery tests. Hosting scale, resource budget, provider configuration, availability and recovery objectives remain unprovided; production sizing is unverified.

## Ordered delivery and acceptance

1. PostgreSQL configuration, migration ledger, explicit transaction interface, isolated database tests.
2. Native booking/CRM schema and repository with database-enforced overlap prevention, idempotency, and email outbox; concurrency and rollback checks against real PostgreSQL.
3. Connect Express routes and React consumers; test public and admin journeys and failure states.
4. Migrate remaining module-owned data/contracts, resolving conflicting SQLite schemas without silent data loss.
5. Rehearse read-only SQLite export/import, compare counts/relationships and restore; retain source backup.
6. Reconcile dependencies, clean install, build, full test gate, security checks, browser flows, load and recovery evidence.

No slice or release is complete until its relevant checks pass. Existing SQLite tests are not PostgreSQL compatibility evidence.

## Acceptance evidence

Pending. Track commands and results here as implementation progresses. Current release status: blocked; application still uses SQLite and migration is incomplete.

## Implementation and fresh evidence — 2026-09-28

- Installed exact PostgreSQL driver `pg@8.23.0`, registry-verified (Node >=16; local Node22 compatible). Backend standalone lockfile regenerated. Fixed nonexistent `pino-pretty@11.4.0` pin to published `11.3.0`, and declared already-imported helmet/better-sqlite3 dependencies. Root workspace lockfile is not yet reconciled.
- Added explicit PostgreSQL migrations/checksum ledger, pooled async connections and client-owned transactions in `backend/postgres`.
- Added native booking/CRM/email-outbox schema, owner-scoped contact deduplication, database-enforced overlap constraint, request hashing for idempotency, page timezone conversion, reschedule/cancel operations and public Express API.
- Added optional email worker with retry state and ordering. Provider tests are simulated, not live delivery evidence.
- Real PostgreSQL18.4 disposable-cluster integration test passed for migration replay, concurrency conflict, idempotency replay/mismatch, Asia/Kolkata conversion, availability, rescheduling, blackout rollback, cancellation, contact deduplication, atomic notification failure rollback, HTTP booking and controlled email dispatch. Command: `powershell -NoProfile -File scripts/test-postgres.ps1` (outside sandbox because Windows initdb restricted token creation fails inside it).
- `npm test` passed: 408 parsed source files, legacy booking regression and four transactional-email tests. Restored the SQLite native binary using its installed package's official install script; plain npm rebuild reported success without restoring it. Fixed an existing block-scoped email_status response error and preserved legacy booking id compatibility. Customer portal tests follow the supplied management URL.
- Backend npm audit reports 15 vulnerabilities (10 moderate, 5 high); compatible remediation/reverification is outstanding. No blanket forced audit upgrade was applied.
- PostgreSQL runtime is currently an isolated public booking API. The default app still runs SQLite; other modules, admin operations, complete React journey, data import and production cutover are NOT migrated/verified. Existing SQLite files were not converted or deleted.

Runbook: [PostgreSQL development runtime](../../backend/postgres/README.md).
