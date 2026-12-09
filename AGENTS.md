<!-- Generated from rules/nucleo.md + rules/ambos.md. Edit the rules, then regenerate. -->

# Core rules — every project, every agent

Central rule: implement the minimal change that fully solves the request. Keep what already works.
Propose extra improvements separately, and ask before any change of scope or business rule.
Agree on the next change and finish it before starting another.

## N1 — Scope justified by necessity
- Modify only what is needed. Every touched file must be explainable as necessary for this request; a file changed only for style is out.
- Extra security, organization, or performance ideas: propose them separately and wait for a decision.
- Ambiguity that affects behavior: ask before implementing that part.
- Out-of-scope edge cases: record them as pending; do not build them.

## N2 — No churn
- Keep working code even if you prefer another style.
- Edit the affected block; never rewrite a whole file. Replacing a line to change it is fine; deleting and rebuilding blocks is not.
- No unrequested reformatting, import reordering, or renaming.

## N3 — No over-engineering
- No new abstraction, dependency, or configuration without asking.
- Reuse existing utilities; search before creating.

## N4 — Business decisions
- Read the applicable files in `docs/decisiones/vigentes/` before implementing.
- Never change a business rule for technical convenience: ask for a decision.
- When a decision changes: copy it to `docs/decisiones/historico/DEC-NNN-slug_vN.md`, update the file in `vigentes/` (version + 1) in the same change as the code.
- Do not read `historico/` without asking the user.

## N5 — Bugs: understand before fixing (skill `corregir-con-regresion`)
- Reproduce, name the root cause, search for the same pattern elsewhere.
- Regression test from the real failure: fails before the fix, passes after, named `BUG-NNN`.
- No refactoring inside a fix. Never delete or weaken a regression test without a recorded decision.

## N6 — Common AI errors (never)
- Weakening or deleting tests to make them pass; tests that only mirror the implementation.
- Empty `catch`, leftover debug code, comments that narrate the change.
- Invented APIs or options: check current docs before using a library.
- Unrequested dependencies, lockfile, config, or environment changes.
- Breaking public contracts (signatures, endpoints) without asking.
- Overwriting someone else's pending work: check `git status` before editing.
- Declaring done without verification: report command, exit code, and what remains uncertain.

## N7 — Communication
- Questions: one at a time, then stop. Table `Opción | Qué ganás | Qué perdés`, recommended option marked ⭐, close with `Respondé 1 o 2`.
- Progress: **Hecho** / **Falta** / **Bloqueo**. Short answers.

## N8 — Before writing code
- Load every skill whose trigger matches the request and the touched paths; announce in one line which ones and why.
- New project, module, or endpoint: run the `entrevista-arranque` skill first (goal, directory, architecture, minimal DTO fields, errors, API version).
- Principles, applied proportionally: SOLID, OOP, REST for client-server, DDD (strategic always, tactical only with invariants), minimal DTO + interface, error catalog with HTTP status, OpenAPI, API versioning by folder + public route `/api/v1`.

## N9 — Git and delivery (skill `entrega-por-plataforma`)
- Work on `fix/`, `feat/`, or `chore/` branches from `develop`; never commit or push directly to `main`, `develop`, or `release/*`.
- Every change enters `develop` through a PR/MR. `develop` → `main` only when the user says so.
- pre-commit and pre-push gates must pass; coverage never drops below the baseline; never use `--no-verify`.
- GitLab only: one commit from the tip of `develop`, no AI tool files, no `.md` (skill `gitlab-rebase-push`).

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
