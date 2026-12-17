# Module architecture and vertical delivery

## Capabilities and layers
A module owns a business capability, such as bookings or billing. A layer has a technical
responsibility, such as presentation or persistence. Build a capability through all
needed layers, then validate its connections to other capabilities.

Use selected-stack conventions. This structure illustrates ownership; do not create
every folder or relocate existing BookMe files merely to match it.

```text
project/
  apps/
    web/src/features/<capability>/   # UI, client adapter, local tests
    api/src/modules/<capability>/   # endpoint, use case, rules, storage adapter
  contracts/                        # shared public schemas when useful
  migrations/                       # ordered durable data changes
  tests/journeys/                    # complete critical user flows
  scripts/                          # documented engineering commands
  docs/
    decisions/                      # stack and major design decisions
    tasks/                          # slice plans and evidence
    runbooks/                       # deployment and recovery
```

A small project may use one app with internal modules. Shared packages need real consumers.
Avoid empty scaffolding and abstractions without a current purpose.

## Responsibilities
| Boundary | Owns | Keep outside it |
| --- | --- | --- |
| UI/caller | Accessible interaction and truthful states | Trusted authorization and database credentials |
| Transport/API | Parsing, input validation, authentication, response contract | Duplicate business rules |
| Use case | Action, permissions and transaction orchestration | Framework request objects |
| Domain | Invariants and valid state transitions | Network calls and UI state |
| Storage/provider adapter | Queries and external protocols | Independent business-policy copies |
| Composition root | Wiring and configuration | Unrelated feature logic |

Enter through public interfaces. Isolate business logic from vendor/framework details
with narrow functions/adapters where useful; classes and interface files are optional.

## Module contract
For substantial modules record:
- Responsibility, owner, public operations and consumers.
- Owned data, invariants and transaction boundary.
- Input/output schemas, validation and stable error meanings.
- Identity, authorization and tenant context.
- Dependencies and allowed calls; avoid circular module dependencies.
- Duplicate handling, timeouts, retry limits and concurrency rules where applicable.
- Logs/metrics, resource budget and recovery behavior.
- Contract version and compatibility policy.

One module owns writes to each entity. Other modules use its public operations or
documented read contracts. Reporting can use a deliberate read model.
Avoid accessing another module's private tables or helpers without an explicit contract.
Prefer in-process calls until actual isolation or scaling requirements justify a network boundary.

## Complete one slice
1. Specify the user action, persisted outcome and an important failure case.
2. Define contracts and a testable business invariant.
3. Implement minimal storage/business behavior with focused checks.
4. Connect the real endpoint/caller, authorization and error mapping.
5. Connect UI if applicable, including loading, empty, success and failure states.
6. Validate the complete path using isolated real persistence and controlled providers.
7. Check affected consumers and failure propagation across boundaries.
8. Record acceptance evidence and compatibility before marking the slice complete.

## Example: booking
Illustrative design, not a verified description of BookMe:
- UI submits a valid service and slot.
- API validates the request and permitted business/tenant scope.
- Business operation enforces availability and duplicates within an atomic transaction.
- Storage constraints or equivalent atomic logic prevent conflicting successful claims.
- Notification delivery has separate pending/sent/failed state and bounded retries.
- UI reports the persisted booking separately from notification delivery.
- Tests cover valid booking, unauthorized access, simultaneous claims, repeated requests
  and provider failure. Email failure must not silently erase a confirmed booking.

Select a durable delivery mechanism only if delivery guarantees require it.
Event contracts need identity, schema version, ordering assumptions, duplicate handling
and recovery; do not add a broker without a demonstrated need.

## Future changes
Keep configuration out of domain rules and isolate vendor APIs where useful.
Prefer additive contracts, explicit migrations and deprecation windows.
Extract services only when measured scaling, ownership or isolation needs outweigh
network, consistency and operational costs.
