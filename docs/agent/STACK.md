# Stack selection and stable versions

## User selection before development
Prepare concrete choices from the project brief and ask the user to select one or
specify an alternative. A recommendation, unanswered question, elapsed time or existing
manifest is not consent. This requirement comes from the user's requested workflow.
Research and planning may proceed while selection is pending.

The user selected React + Node/Express + PostgreSQL (option 2) on 2026-09-28.
The authoritative decision and migration evidence are in [the migration task](../tasks/postgresql-migration.md).
Do not request this selection again within its recorded scope.

## Selection inputs
Use [PRODUCT](PRODUCT.md) to establish application type, core journeys, SEO/offline needs,
data consistency, concurrent activity, tenancy, sensitive data, integrations, hosting,
resource budget, team skills, deadline and existing compatibility obligations.
Ask about unknowns that change the architecture; label other assumptions.

## Compare approaches before selecting tools
These are categories, not preselected products or performance guarantees.
For actual recommendations, name technologies and verify their official documentation.

| Scope | Candidate approach | Tradeoff to explain |
| --- | --- | --- |
| Content and lead generation | Static pages with minimal server functionality | Dynamic workflows may need an additional service |
| Booking, CRUD or business app | Modular monolith and transactional database | Data operations and deployment ownership |
| Interactive workspace | Client application with a defined API | Bundle cost and client/server coordination |
| Mobile/offline workflow | Mobile client and explicit sync design | Platform delivery and conflict resolution |
| Data/ML processing | Job-oriented service with bounded workers | Compute cost and failure/data lifecycle |

Combine approaches only when scope requires it. Each database, cache, queue, ORM and AI
service must have a stated job. Prefer one tool per job and account for ongoing cost.

## Comparison presented to the user
For two or three viable choices, show:
- Fit to each required user journey.
- Language, runtime, UI, API, storage, testing and deployment technologies.
- Exact candidate versions, support status, official sources and checked date.
- Compatibility, native-module/platform requirements and material licensing constraints.
- Estimated CPU/RAM/storage and monthly costs, with assumptions clearly marked.
- Team familiarity, maintenance burden, migration effort and vendor dependence.
- Weaknesses and recommendation rationale.

Do not propose a rewrite solely because a newer framework exists.

## Stable version procedure
1. Check official release, support and migration documentation at selection time.
   Separate the latest release from a supported production line.
2. Prefer maintained stable versions and LTS where available. Preview/nightly versions
   require an explicit user choice and documented tradeoffs.
3. Validate the combination: runtime, package manager, framework, plugins, drivers,
   test tools, native modules and deployment OS/architecture.
4. Record exact resolved versions, generate the appropriate lockfile and pin the
   toolchain/artifact. Avoid floating latest tags in production.
5. Prove a clean install, build and representative runtime path in an isolated environment.
6. If a version cannot be verified, mark it pending. Do not invent a version or silently
   substitute another stack.

### Official references checked on 2026-09-27
The [Node.js release page](https://nodejs.org/en/about/previous-releases) listed
Node 24 and 22 as LTS, Node 26 as Current and Node 20 as EOL. Recheck at selection time;
this observation does not upgrade BookMe.

For npm projects, [npm ci](https://docs.npmjs.com/cli/commands/npm-ci/) uses a matching
lockfile and fails on manifest/lock mismatch. Run clean-install validation in isolation
because it replaces installed dependencies.
[Semantic Versioning](https://semver.org/spec/v2.0.0.html) communicates compatibility
intent; it does not replace compatibility tests.

## Decision record
Complete in the project's task/decision record after selection:
- State: PROPOSED / SELECTED / SUPERSEDED
- Brief and date:
- Options presented:
- Selected option and explicit user response/reference:
- Scope covered:
- Components and exact versions:
- Official sources, support horizon and checked date:
- Compatibility proof:
- Resource/hosting constraints:
- Accepted tradeoffs:
- Conditions requiring a new decision:

Preserve superseded decisions with a replacement link. Routine compatible maintenance
follows RELEASE.md; material changes outside the selection require a new choice.
