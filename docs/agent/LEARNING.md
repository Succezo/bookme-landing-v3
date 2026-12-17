# Continuous improvement

## Evidence-based loop
Self-improvement means better tests, decisions, scripts and instructions after observed
failures. It does not retrain the model or grant additional production authority.

1. Capture a reproducible failure or measured improvement with redacted evidence.
2. Identify whether the cause is code, contract, environment, test or assumption.
3. Add the smallest prevention within authorized scope.
4. Verify the original case and a neighboring valid case to detect overcorrection.
5. Retain improvements that help without weakening required checks.
6. Merge duplicates and retire obsolete rules with recorded reasons.

Promote only durable recurring rules to AGENTS.md. Keep detail in task records.

## Lesson template
- Date, task and module:
- Observation and reproducible evidence:
- Root cause and confidence:
- Prevention and cost:
- Regression and neighboring valid case:
- Actual result:
- Owner and revisit condition/date:

No completed improvement experiments are recorded by this setup.

## Efficiency
Track successful completion, escaped defects, rework, cycle time, unnecessary questions
and available compute cost. Compare similar tasks and report sample limitations.
Reduce repeated context loading and redundant checks while preserving necessary proof.

## Operational learning
Use deterministic health checks and existing metrics first. Define sample requirements,
sustained thresholds, cooldown and deduplication from service objectives.
Distinguish missing telemetry from health; exclude labeled drills.

Invoke an agent only for an actionable incident with bounded redacted context.
Its output should state evidence, uncertainty, likely cause and next check.
Proposed fixes return through the normal task/release workflow.
Diagnosis does not itself authorize rollback, data mutation or notifications.

No monitor, recurring model run, upgrade bot or notification is installed.
Add these only with explicit ownership, cost and appropriate authorization.
