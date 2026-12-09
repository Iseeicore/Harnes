---
type: plan
title: "Harness: agent-agnostic guardrails for AI coding"
status: draft
created: 2026-12-08
---

# Harness — Plan

## 1. Problem

AI agents write code that works, but nobody reviews 50,000 lines. Without a harness:

- A one-line change spreads to 3 files (scope creep).
- Lines are deleted and rewritten identically (churn: wasted tokens, noisy diffs).
- Ideas are implemented instead of suggested (over-engineering).
- Business decisions live in chat and get lost or silently contradicted.
- A bug is fixed in one place while the same bug lives in five others (double work).

## 2. Key constraint: subscription, never API

The harness never calls a model. It wraps agents the user already runs by
subscription (Claude Code, Codex CLI, Gemini CLI, OpenCode...).
Consequence: it cannot intercept the model. It controls the agent through three layers:

| Layer | Mechanism | Strength |
|-------|-----------|----------|
| 1. Instructions | Generates `AGENTS.md` (single source, DEC-006); `CLAUDE.md` = `@AGENTS.md`, `GEMINI.md` = `@./AGENTS.md` | Advisory: the agent may ignore it |
| 2. Agent hooks | Installs hooks where the agent supports them (Claude Code: yes; others: verify per agent) | Blocks during the session |
| 3. Git gates | Analyzes `git diff` before commit (pre-commit hook + `harness check`) | **Enforced, agent-agnostic** |

Layer 3 is the core. Whatever agent wrote the code, the diff is judged the same way.

## 3. Stack recommendation

**Go + Cobra** (CLI) — later Bubble Tea / Fang for richer TUI output.

- Single static binary for Windows/macOS/Linux: install once, use in every repo.
- Fast startup, which matters for git hooks that run on every commit.
- Same ecosystem as tools already in use (engram, gentle-ai are Go).
- Good git tooling (`go-git`, or shell out to `git`).

Alternative: **TypeScript + Bun** (`bun build --compile` gives a binary).
Pro: language already used daily. Con: larger binary, slower cold start in hooks.

## 4. Rules (the contract every agent receives)

### Central rule
> Implement the minimal change that fully solves the request. Keep what already works.
> Propose extra improvements separately, and ask before any change of scope or business rule.

Work agreement: agree on the next change and finish it before taking on another improvement.

### R1 — Minimal scope, justified by necessity
| Situation | Agent behavior |
|-----------|----------------|
| Point change | Modify only what is needed to solve it. |
| Extra security, organization or performance improvement | Explain it as a separate proposal and wait for the user's decision. |
| Ambiguity that affects behavior | Ask before implementing that part. |
| Existing code that works | Keep it, even if the agent prefers another style. |
| Code that must change | Edit the affected block; never rewrite the whole file. |
| Exceptional case out of scope | Record it as pending; do not build an anticipated solution. |

- File count is NOT the measure. Three files can be correct (an interface and its consumers).
  The requirement: every touched file must be explainable as *necessary to solve this problem*.
  A file changed only for style is out.
- Improvements go to `docs/suggestions.md` or the final answer, never into the diff.

### R2 — No churn
- Replacing a line to modify it is normal.
- Deleting blocks and rebuilding them without need is noise and risk: blocked.
- No reformatting, reordering imports or renaming that was not requested: the review must show
  mainly the requested behavior changes, not cosmetic changes that hide them.

### R3 — No over-engineering
- Cover the case asked. Edge cases that are real but out of scope are **recorded**, not built:
  they go to a decision or a backlog note.
- No new abstraction, dependency or config without asking.

### R4 — Decisions are documented
```
docs/decisiones/
├── README.md
├── vigentes/
│   └── DEC-001-politica-de-pagos.md
└── historico/
    ├── README.md
    └── DEC-001-politica-de-pagos_v1.md
```
Each decision has: ID and version; status (`propuesta`, `vigente`, `sustituida`);
date and who validated it; what was decided and why; scope, consequences, open questions;
link to the previous version or its replacement.
- Before implementing, the agent reads the applicable decisions in `vigentes/`.
- Changing a business rule for technical convenience is forbidden: the agent asks for a decision.

### R5 — Decision versioning
- When a decision changes, **in the same change as the code**:
  1. Copy the current version to `historico/DEC-NNN-slug_vN.md`.
  2. Update the file in `vigentes/` (same name, version + 1, link to the archived copy).
- The file in `vigentes/` keeps its path, so links never break.
- `historico/README.md`: these documents must not be used to implement current behavior;
  the agent asks the user before reading them.

### R6 — Corrections without double work
Cycle: **understand → delimit → ask relevant doubts → modify → verify → review the diff → update affected decisions.**
1. Reproduce or locate the problem first; name the root cause, not the symptom.
2. Search the repo for the same pattern (siblings of the bug); fix all in one pass or list the ones left out and why.
3. No refactoring while fixing a bug: separate changes so the fix stays reviewable.
4. Add a regression test that would have caught the original bug.
5. Add one line to `docs/lessons.md` (pattern → rule).
6. Do not "fix the fix": if a correction breaks something, revert and re-plan.
7. Regression tests come from REAL failures (no smoke tests): they must fail before the fix and pass after,
   are named `BUG-NNN`, and are never deleted or weakened without a recorded decision.
   Each bug is documented in `docs/bugs/BUG-NNN-slug.md`. Skill: `corregir-con-regresion`.

### R7 — Other common AI errors to guard against
| Error | Detection |
|-------|-----------|
| Weakening or deleting tests to make them pass | diff: removed assertions / skipped tests; any `BUG-NNN` test touched = block |
| Swallowing errors (empty `catch`) | pattern check |
| Duplicating an existing util instead of reusing it | search before create (rule) |
| Invented APIs / library options | rule: verify docs before use |
| Leftover debug code (`console.log`, `print`) | pattern check |
| Unrequested dependencies or lockfile changes | diff: manifest/lockfile touched |
| Comments that narrate the change ("now we do X") | pattern check |
| Breaking public contracts (signatures, endpoints) | diff: exported symbol changed |
| Silent config / env changes | diff: config files touched |
| Tests that only mirror the implementation | rule: test behavior, not code |
| Overwriting someone else's or pending work | check `git status` before editing |
| Declaring done without verifying | report: what was verified, what remains uncertain |

### R8 — Communication format
**Questions** (one at a time, then stop):
```
<question>

| Option | What you gain | What you lose |
|--------|---------------|---------------|
| 1. <recommended> ⭐ | ... | ... |
| 2. <alternative>    | ... | ... |

Answer 1 or 2.
```
**Progress reports**:
```
Done:    <what was completed, with paths>
Pending: <what remains>
Blocker: <what stops progress, or "none">
```
Answers stay short and to the point.

### R9 — Start-up interview and engineering principles
- Before any code, the `entrevista-arranque` skill asks, one at a time: goal, directory,
  architecture, data contract (minimal DTO fields), error codes, API version folder.
- Always-on principles (SOLID, OOP, REST, DDD, DTO + interface, error catalog, Swagger,
  folder versioning): `~/.claude/skills/entrevista-arranque/references/principios.md`.
- API versioning (DEC-011): folders `api/v1/` + public route `/api/v1/...`, prefix declared once per
  version; the mechanism is looked up in the framework's current docs and recorded per project.

### R11 — Branch strategy (DEC-007)
- Permanent branches: `main` (only correct, approved code), `develop` (development), `release/X.Y.Z` (approved versions).
- Work branches come from `develop` and return to it: `fix/<slug>`, `feat/<slug>`, `chore/<slug>`
  (`chore/` for initial loads and point changes without new behavior).
- Never commit directly to `main` or `develop`. Gate: `harness check` blocks commits on those branches.
- Every change enters `develop` through a PR/MR. `develop` → `main` through a PR only when the user says so.

### R12 — Delivery per platform (DEC-008, DEC-009)
- Both platforms: pre-commit (format, lint, typecheck, unit tests), pre-push (full suite + coverage),
  coverage never below baseline, CI test pipeline mandatory.
- GitLab only: one commit from tip of `develop`, no AI tool files, no `.md` (skill `gitlab-rebase-push`).
- Skill source: `skills/entrega-por-plataforma/` in this repo, installed to `~/.claude/skills/`.

### R10 — Skill triggers before writing code
- Before the first edit, the agent matches the request (task + file paths) against the trigger table
  and loads every skill that applies. Several skills can apply at once.
- The agent announces in one line which skills it loaded and why.
- If a skill is close but not exact, the agent names it with one pro and one con and lets the user decide.
- Trigger table: built from each `SKILL.md` frontmatter `description` (`Trigger: ...`) and rendered
  into `AGENTS.md` by `harness sync`.
- Enforcement: `harness task start` records the skills declared for the task; `harness check` warns
  when changed paths match a trigger whose skill was not declared.

## 5. CLI surface (MVP)

```
harness init                 # creates docs/decisions/{active,deprecated}, rule source, git hooks
harness sync                 # renders rules into AGENTS.md; ensures CLAUDE.md/GEMINI.md import it
harness task start "<desc>" --files a.ts b.ts   # declares scope for the current change
harness check                # runs diff gates: scope, churn, R7 patterns
harness decision new <slug>
harness decision supersede <id> <slug>          # moves to deprecated/ as _vN, writes new one
harness lesson add "<pattern>" "<rule>"
harness skills index         # builds the trigger table from SKILL.md files
```

`harness check` output: **block** (scope violation, churn, test weakening) or **warn**
(suggestion-level), with file and line.

## 6. Architecture

Layered (DEC-003): `cmd` → `service` → `repository`.

```
cmd/harness/            # Cobra commands: parse flags, call a service, print the result
internal/
  model/                # domain structs: Task, Decision, Bug, Finding
  service/              # rules: scope, churn, decisions, lessons, gates, sync
  repository/           # git, filesystem, agent instruction file writers
```

- Each layer only calls the one below it.
- Services depend on repository interfaces (SOLID D), so rules are tested without a real git repo.

## 7. Roadmap

| Phase | Deliverable | Done when |
|-------|-------------|-----------|
| 0 | Rules written (section 4) as `rules/*.md` — **in progress**: `rules/nucleo.md`, `AGENTS.md` assembled by hand, log in `docs/fase-0/bitacora.md` | Used by hand in one real project for a week |
| 1 | `init`, `sync`, `decision new/supersede` | Decisions flow works in 1 repo |
| 2 | `check`: churn + scope gates, pre-commit hook | Blocks a real churn diff |
| 3 | R7 pattern gates + `lesson add` | Catches test weakening and empty catch |
| 4 | Claude Code hooks adapter; other agents after verifying their hook support | Same block in-session |
| 5 | TUI report (Bubble Tea/Fang) | Optional |

Phase 0 first: validate the rules on real work before writing code for them.

## 8. Open questions

- ~~Confirm stack~~ → **Go + Cobra** (confirmed 2026-12-08).
- ~~Harness project directory~~ → `C:\proyectos\harness` (DEC-002).
- ~~Harness architecture~~ → layers (DEC-003).
- ~~Decision file language~~ → Spanish (DEC-004).
- ~~Where the rule source lives~~ → `C:\proyectos\harness\rules\` in git; per-project exceptions in `.harness/rules/` (DEC-005).
- ~~Agent instruction files~~ → `AGENTS.md` single source; `CLAUDE.md` and `GEMINI.md` only import it (DEC-006).
