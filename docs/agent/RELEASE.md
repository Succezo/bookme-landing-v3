# Scripts, production and upgrades

## Script contract after stack selection
Use selected-ecosystem tools. Document prerequisites, inputs, side effects and exit codes.
The names below describe proposed roles; these commands are not installed by this setup.

| Role | Required behavior |
| --- | --- |
| doctor | Read-only toolchain/config checks with secret redaction |
| install | Reproduce dependencies with matching toolchain and lockfile |
| dev | Start an explicitly configured local environment |
| check | Applicable format/lint/type/schema checks without unrelated rewrites |
| test | Deterministic unit/module tests with isolated fixtures |
| test:integration | Real storage/contracts in a disposable environment |
| test:journey | Critical full flows with explicit target and cleanup |
| build | Production artifact from known source and dependency versions |
| verify | Required non-production checks in order; nonzero exit on required failure |
| migrate | Versioned data changes against an explicitly identified target |
| smoke | Verify the stated environment; label test writes |
| release | Deploy the verified artifact within existing authorization |

Implement only needed roles. Missing/skipped required checks must not report success.
Document OS support and use portable tools or explicit adapters.
Quote paths, bound timeouts, propagate child exits and redact sensitive output.
Installation must not silently migrate data or start production services.
Make mutations retry-safe where possible and document recovery otherwise.
Avoid unpinned remote scripts and blanket lockfile deletion as dependency repair.

## Production gates
Record pass, fail, unverified or inapplicable with reasons and evidence.

| Gate | Evidence |
| --- | --- |
| Reproducibility | Clean install/build on target platform with exact selected versions |
| Behavior | Required slices and connected journeys pass |
| Security | Ownership checks, validated inputs, protected secrets, reviewed dependencies |
| Data | Constraints, migration rehearsal, durable storage and tested restore |
| Resources | Representative latency/error/memory/CPU within agreed budgets |
| Experience | Accessible mobile/keyboard flow and clear errors |
| Operations | Validated config, logs, health/readiness, timeouts, graceful shutdown |
| Release | Artifact identity, target, smoke result and recovery procedure |
| Ownership | Operator, incident route, maintenance owner and support horizon |

Set availability, recovery time and acceptable data loss from project needs.
Do not imply zero downtime or zero loss without demonstrating that design.

## Deployment and recovery
Promote the same verified artifact when supported. Use representative staging with
isolated data/providers. Rehearse migrations at realistic data volume and check old/new
application compatibility. Introduce additive fields before retiring old consumers.
Record artifact, configuration version, migration state and health.
Use staged rollout when appropriate. Roll code back only if data/contracts remain
compatible; otherwise use a tested forward repair or restore procedure with explicit
data-loss implications. A backup is not recovery evidence until restored.

## Performance
Agree budgets from user journeys and the selected hosting envelope. Record hardware,
runtime, dataset, concurrency, warmup, duration, sample count, p50/p95, errors and
memory/CPU as applicable. Repeat before/after runs on the same setup and include failures.
For UI work measure asset sizes and relevant low-end-device behavior.
Use bounded inputs, pagination, indexes and batching where justified.
Caching needs invalidation rules; retries need limits and duplicate-safe operations.

## Future updates
1. Check official support, release notes and security information on an agreed cadence.
2. Identify affected modules, contracts, toolchains and platform/native dependencies.
3. Propose a small compatible update; material changes outside the stack decision return to selection.
4. Regenerate/review lockfiles using the selected package manager.
5. Validate clean installation, affected behavior, consumers and applicable release gates.
6. Record before/after versions, evidence, artifact and recovery plan.
7. Release within authorization and observe agreed indicators.
8. Remove old contracts only after consumers migrate and the deprecation window ends.

Patch/minor labels do not waive testing. Prioritize applicable urgent vulnerabilities.
This document creates no scheduled updates or automatic deployments.

## BookMe historical baseline
The following evidence was collected on 2026-09-27 before this rewrite, not freshly rerun:
- No Git working tree; this setup installs no Git repository or CI service.
- Local Node v22.23.2 and npm 10.9.8.
- npm test exited 1: 337 parsed files and one backend/server.js syntax failure,
  “Unexpected identifier 'property'”; chained backend tests did not execute.
- npm run build exited 1: missing @rollup/rollup-win32-x64-msvc.
- backend/server.js imported helmet and better-sqlite3 without manifest declarations.
- check-syntax.cjs depended on a parser under frontend/node_modules.
- Default tests included only booking and transactional email suites.

Reproduce and resolve relevant blockers after selection before claiming a release candidate.
This rewrite changes documentation only.
