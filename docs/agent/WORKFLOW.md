# Engineering workflow
Version 2.0 · Updated 2026-09-27 · Ready for project discovery and stack selection

## Start here
Describe the problem, select the stack, define module boundaries, then deliver complete
user journeys. Optimize for reliable outcomes, low operating cost and understandable code.

## Guide
| Document | Purpose |
| --- | --- |
| [PRODUCT](PRODUCT.md) | Project description, constraints and customer evidence |
| [STACK](STACK.md) | Scope-based options, supported versions and user selection |
| [ARCHITECTURE](ARCHITECTURE.md) | Module ownership, contracts and vertical slices |
| [TASK](TASK.md) | One task's plan, decisions and acceptance evidence |
| [REVIEW](REVIEW.md) | Layer, module and connected-journey validation |
| [RELEASE](RELEASE.md) | Script conventions, production gates and future upgrades |
| [LEARNING](LEARNING.md) | Verified lessons and efficient improvement |

## Full lifecycle
| Stage | Work | Evidence needed to advance |
| --- | --- | --- |
| Discover | Define users, jobs, data, scope, integrations and constraints | Brief separates facts, assumptions and success measures |
| Select | Compare two or three suitable stacks and supported versions | Explicit user selection recorded with scope |
| Design | Map modules, data ownership, interfaces and risks | Contracts and first slice are defined |
| Establish | Configure selected tools, scripts, fixtures and environment | Clean installation and minimal running path |
| Build | Implement one valuable vertical slice | Relevant layer checks and real outcome pass |
| Connect | Integrate with completed modules | Consumer contracts and combined journeys pass |
| Release | Build artifact and rehearse deployment/recovery | Required production gates pass and authorization exists |
| Observe | Measure operational and customer outcomes | Evidence supports continuing, improving or stopping |
| Maintain | Patch, migrate, deprecate and improve | Compatibility and recovery remain verified |

A failed required gate blocks its dependent stage. Independent planning can continue.
An unavailable check is unverified, never passed.

## Proportional planning
| Risk | Examples | Required record |
| --- | --- | --- |
| Small | Copy or local style change | Brief task note and focused check |
| Normal | User flow or API behavior | One TASK record and acceptance evidence |
| High | Identity, money, schema, concurrency, deletion | TASK plus failure/recovery and relevant integration evidence |

Do not repeat stack selection within an existing explicit decision. Reopen it when
hosting, data needs, major technology or resource assumptions materially change.
Routine implementation choices stay with the agent.

## Delivery order
Build a walking skeleton: one minimal caller-to-data path that runs in a test environment.
Then finish the first useful slice and connect it to completed slices before starting
the next. Build shared foundations only as required. Avoid delivering all screens,
then all endpoints, then integrating everything at the end.

Parallel work, when explicitly chosen, needs stable contracts, isolated fixtures and
one owner per write surface. Fresh combined validation remains necessary.

## Handoff
State the delivered user outcome, exact checks/results, unresolved criteria and release
status. Use language a project owner can understand. Explain the reason for architectural
decisions and the conditions that would justify changing them.

## Starter prompt
> Read AGENTS.md and docs/agent/WORKFLOW.md. My project description is: [description].
> Prepare the brief and compare suitable stacks with supported versions, compatibility,
> resource requirements, costs and tradeoffs. Wait for my explicit stack selection before
> development. After selection, deliver complete vertical slices, validate their boundaries
> and connected journeys, and maintain release and upgrade evidence. Reuse decisions
> already made in this conversation.
