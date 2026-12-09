# Rules — frontend and backend

Source: `Vaults-codigo-depurados` (IDs in brackets). Apply proportionally to the change; a violation outside scope is reported, not fixed.

## A1 — Validate external input at an explicit boundary [C09]
- A type or interface does not validate at runtime: validate every external input where it enters.
- Distinguish missing, invalid, and technical failure. Never discard `null`, `0`, or `""` without knowing what they mean.

## A2 — No secrets anywhere [C18]
- No secrets in code, docs, logs, telemetry, URLs, or test data.
- If a secret was exposed, rotate it; deleting it from the repo is not enough.

## A3 — Validate configuration at startup [C19]
- Required configuration is validated at startup; fail fast if missing.
- The secret-free template (`.env.example`) matches exactly what the code reads.
- Document which values are fixed at build time and which are read at runtime.

## A4 — Diagnose with the real environment [C21]
- Before blaming a component, identify version, configuration, and which component actually responded.
- Never diagnose with data from another environment.

## A5 — Never simulate success [C22]
- A missing integration fails visibly; no stub that pretends to work.
- A feature flag has an owner and a removal condition.

## A6 — Explicit time handling [BE10]
- Separate instant, civil date, and duration. Use IANA time zones.
- Precision and units are explicit. Tests control the clock.

## A7 — Server-side authorization, deny by default [BE11, FE09]
- Authorize on the server per resource; deny by default.
- A UI guard or a role sent by the client proves nothing. The frontend bundle is public.

## A8 — Timeouts and safe retries [BE13, FE08]
- Every external call has a timeout and a total time budget.
- Retry only safe operations, with a limit and jitter. Respect `429` and `Retry-After`.
- Never repeat a write whose result is uncertain. Distinguish `401` from `403`.

## A9 — Verification report with evidence [C16]
- Report command, exit code, and real scope of what was verified.
- Separate pre-existing failures from new ones. If a count differs, explain it; never rerun until it matches.
