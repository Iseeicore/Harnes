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
