---
name: entrega-por-plataforma
description: "Trigger: commit, push, pre-commit, pre-push, coverage, cobertura, pipeline, CI, gitlab, github, PR, MR. Apply the delivery rules of the repo's platform: shared quality gates plus GitLab-only restrictions."
license: Apache-2.0
metadata:
  author: "cesar-antonio"
  version: "1.0"
---

## Activation Contract

Load before committing, pushing, configuring git hooks, coverage, or CI in any repo.
Skip for read-only work.

## Hard Rules

- Detect the platform from `git remote get-url <remote>`: `gitlab` or `git.minsa.gob.pe` = GitLab; `github.com` = GitHub; anything else = unknown (apply shared rules and warn).
- Branches (DEC-007): work on `fix/`, `feat/`, `chore/` from `develop`; never commit directly to `main`, `develop`, or `release/*`.
- Shared quality gates, both platforms:
  - pre-commit: format check, lint, typecheck, fast unit tests.
  - pre-push: full test suite with coverage.
  - Coverage never drops below the repo's current baseline; the threshold lives in the test config (`vitest` `coverage.thresholds`, `pytest --cov-fail-under`, `jest` `coverageThreshold`).
  - A CI test pipeline is mandatory and runs the same scripts as the hooks. A repo without one is a **Bloqueo** to report.
- Hooks: reuse the repo's tool (lefthook, scripts); if none exists, use lefthook. The global `core.hooksPath` forwards to the repo hook: never replace it.
- Never weaken a gate to make a commit pass (no `--no-verify`, no lowered threshold) without a recorded decision.

## Decision Gates

| Platform | Specific rules |
|----------|----------------|
| GitHub | Several commits per branch allowed. PR into `develop`. CI in `.github/workflows/ci.yml`, triggered on PR and on push to `develop` and `main`; the repo owns it. |
| GitLab | Push with the `gitlab-rebase-push` skill: one commit from the tip of `develop`, no AI tool files, no `.md` outside the allowed list. `.gitlab-ci.yml` belongs to Infrastructure: if it lacks a test stage, propose one (rules, `npm ci`, no cache, no deploy, no secrets) and report it as Bloqueo; never edit it without approval. |
| Unknown | Shared gates only; warn that no platform rules apply. |

## Execution Steps

1. Detect platform and current branch; stop if on a protected branch.
2. Verify hooks and CI exist; if missing, propose them as a separate change.
3. Run the pre-push gates locally and report command, exit code, and coverage vs baseline.
4. Deliver with the platform rule from Decision Gates.

## Output Contract

- Platform, branch, gates run (command + exit code), coverage vs baseline, delivery action, Bloqueos.

## References

- `~/.claude/hooks/reglas-git/guardia-push.mjs` — platform detection and push guard.
- `~/.claude/skills/gitlab-rebase-push/SKILL.md` — GitLab delivery.
