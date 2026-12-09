---
name: gitlab-rebase-push
description: "Trigger: subir a gitlab, mandar al gitlab, armar el MR, push a la rama institucional, subir los cambios al repo institucional. Rebases finished local work onto the real tip of the target institutional branch, scrubs AI-tool files before it leaves the machine, and writes a short commit message (title plus compact plain lines, one per change, no dash or folder prefix) — never an orphan commit, a paragraph, or a merge request."
license: MIT
metadata:
  author: cesar-huayaney
  version: "1.1"
---

## Activation Contract

Load before pushing finished local work to a project's institutional/canonical git
remote — a remote separate from the day-to-day development remote (for example, an
organization's own GitLab host, while daily work happens on GitHub or another
provider). Also load before creating the branch and commit that push will use, since
this skill governs how both get built, not just the push itself.

## Hard Rules

- **Never run a broad, unscoped git command that touches the whole working tree
  (`git checkout <ref> -- .`, `git restore .`, `git reset --hard` across the full
  tree, `git add -A`) when `git status` shows uncommitted changes outside the
  files this task owns.** `git checkout <ref> -- .` silently overwrites every
  tracked file in the tree with `<ref>`'s version — including unrelated,
  unstaged, un-stashed work that has no commit anywhere to recover it from. See
  `~/.claude/skills/git-scoped-ops/SKILL.md` for the full protocol; it applies
  to every git operation in this skill's workflow, not just the push step.
- **Never push an orphan commit.** A commit with no shared ancestry with the target
  branch shows a reviewer the entire repository as "new" instead of the real, small
  diff. Always rebase the local commit(s) onto the current tip of the target
  institutional branch before pushing.
- **Never let an AI-tool file reach the institutional remote.** Before the final
  push, list the rebased tree and confirm none of these are present: `CLAUDE.md`,
  `AGENTS.md`, `.claude/`, `.cursor/`, `.windsurf/`, `.mcp.json`, `.codegraph/`,
  `.atl/`, `docs/knowledge/`, `openspec/`, or any other
  AI-assistant reference/config file the project keeps only for local development.
  If the institutional branch's own history already excludes a file, it must stay
  excluded — regardless of whether that file is tracked on the daily-dev remote.
- **Never let an environment file or the orchestration reach the institutional
  remote (R202, G34).** The rebased tree carries no `.env`, `.env.*` or `*.env`
  file other than `.env.example`: the per-environment files (`.env.develop`,
  `.env.calidad`, `.env.produccion`) live outside the repository and the image,
  and Infrastructure injects them at run time. It also carries no
  `docker-compose.yml` nor its variants (`docker-compose.*.yml`, `compose.yml`,
  `compose.*.yml`): the institutional repo gets the `Dockerfile`, and the
  orchestration belongs to Infrastructure. Check it on the final tree
  (`git ls-tree -r --name-only HEAD`), never trust `.gitignore` for it.
- **Write the commit message short and compact, never a run-on paragraph.** A
  conventional title in Spanish, one blank line, then plain lines glued together
  with no blank lines between them: one line per change, not per file. Lines
  carry NO dash or bullet (`- `, `* `) and NO folder or area prefix (never
  `lib/fsm: ...`, `app/api: ...`): each starts directly with what changed, in
  lowercase, and says what changed and why in one sentence ending in a period.
  If the change adds an environment variable, close with one last line: the
  variable, its default, and when it will be switched on. No AI attribution
  lines. The `commit-msg` hook enforces this. Example:
  ```
  fix: referencias como servicio propio y bandera INCIDENCIAS_ENABLED

  catálogo de servicios y bandera de incidencias con un solo lector.
  servicio de referencias (documento, OTP, lista, detalle y reserva); cita ya no ofrece referencias sola.
  variable nueva INCIDENCIAS_ENABLED apagada por defecto, se prenderá cuando se implemente incidencias.
  ```
- **Never push a change that edits a migration the institutional branch already
  has (R77).** Applied migrations are immutable, even to remove comments or
  reformat (R143): the deploy command matches them by name, so the edit never reaches
  existing databases, and tools that compare content flag them as modified and offer
  to reset the database. Before pushing, run
  `git diff --name-status <institutional-branch> HEAD -- <migrations-dir>`: only `A`
  entries are allowed. Any `M`, `R` or `D` on an existing migration stops the push;
  the fix is a new migration (or a bridge migration, R78).
- **Never push a comment the linter cannot see (G37).** Before the
  push, scan the added lines of the outgoing diff in every language: `--` or `/*`
  in SQL, `#` in shell and YAML (not the `#!` shebang), `//` or `/*` in code.
  Confirm each hit by reading the line (a Markdown heading or a `//` inside a URL
  is not a comment; `COMMENT ON` is schema data, R101) and remove the confirmed
  ones before pushing, never after. A migration the institutional branch already
  has is never touched for this (the rule above wins).
- **Never edit what Infrastructure versions in the institutional repo (G34).** The deploy pipeline (`.gitlab-ci.yml`) is theirs: the rebased diff must
  not touch it, and in a conflict or a sync between remotes their version wins.
- **The institutional repo carries a verification stage in `.gitlab-ci.yml` (G39).** When the target branch has no `.gitlab-ci.yml`, the delivery may add
  one with the verification stage only, and its approval belongs to Infrastructure:
  say so in the output, never present it as final. When Infrastructure already
  versions the file, propose the stage to the user for Infrastructure and do not
  touch their jobs. A delivered `.gitlab-ci.yml` must pass these checks:
  - it runs the project's own scripts, the same as the pre-commit and `verificar`;
  - it runs on merge requests and on pushes to the integration and release branches,
    written with `rules` (never `only` or `except`);
  - it installs with `npm ci` and has no `cache:` key;
  - it has no comment lines and no commented-out jobs;
  - it has no deploy job, no migration step and no secrets.
  If the target has no verification stage at all, report it as a delivery note
  without blocking.
- **Never report deploy facts from the local branch (G38).** Variables,
  migrations and deploy steps stated to the user or to Infrastructure are checked on
  the remote ref of the target branch after a `git fetch`
  (`git grep <name> <remote>/<branch>`).
- **Never create a merge request.** The skill ends at the push. Do not open, offer
  or paste the MR link unless the user asks for it.
- **Never invent the target branch.** If it isn't already clear which branch on the
  institutional remote this work continues, ask which one. If none exists yet for
  this change, ask the user for the new branch's name before creating it — don't
  pick one unilaterally.
- **Never trust an assumed branch without checking it against the project's real
  main branch.** A branch that looks like "the" branch for this change (because
  local work started there, or it's the most recent one touching the same files)
  may already be merged and closed. Before rebasing onto it, run
  `git fetch origin <main-branch> <assumed-branch>` and
  `git merge-base --is-ancestor origin/<assumed-branch> origin/<main-branch>`.
  If that succeeds (exit 0), the assumed branch is stale: the real target is the
  main branch's current tip, and this is a *new* change needing a new branch name
  (confirm it with the user), not a rebase of the old one.

## Decision Gates

| Situation | Action |
|---|---|
| An institutional branch already exists for this change | Rebase the local commit(s) onto its current tip |
| No institutional branch exists yet for this change | Ask the user for the branch name before creating one |
| The assumed branch is already an ancestor of the main branch (already merged) | Treat it as stale: fetch the main branch's current tip, ask for a new branch name, create it from that tip, and rebase the commit(s) there instead |
| The local base and the institutional branch share no common ancestor | Don't fall back to an orphan commit — use `git rebase --onto <institutional-branch> <local-base> <local-branch>` to replay just the new commit(s) |
| Any AI-tool file is present in the local working tree | Confirm it is absent from the rebased tree before pushing; never assume `.gitignore` alone kept it out of a from-scratch tree |
| The rebased tree has a `.env.*` file other than `.env.example`, or a `docker-compose*.yml` / `compose*.yml` | Remove it from the commit (not from disk) and re-check the tree before pushing (R202, G34) |
| A drafted commit message reads as a single paragraph, or has blank lines between its bullets | Rewrite it as a title plus compact plain lines, one per change, without dashes or folder prefixes, with the new environment variable on the last line |
| Rebase produces a conflict | Resolve it against the real content intent of both sides — never by discarding the change being pushed |

## Execution Steps

1. Identify the institutional remote and ask which branch on it this change belongs
   to, unless it's already unambiguous from context (`git remote -v`, `git branch -r`).
2. If a branch already exists there for this work, use it. If not, ask the user for
   the branch name before creating one.
3. Confirm the local commit(s) exist on a branch based on the project's normal daily
   working branch.
3b. Check the assumed branch isn't already merged and stale: fetch it and the
    project's main branch, then `git merge-base --is-ancestor origin/<assumed-branch>
    origin/<main-branch>`. If it succeeds, stop — ask the user for a new branch name,
    create it from the main branch's current tip, and use that as the real target
    for the next steps instead of the stale branch.
4. Rebase those commit(s) onto the institutional branch's current tip:
   `git rebase --onto <institutional-branch> <local-base> <local-branch>`.
5. Verify the result with `git show --stat HEAD`: the diff must contain only the
   files this change actually touches — never the whole repository. Then check the
   migrations folder against the institutional branch: only added migrations, none
   modified, renamed or deleted (R77).
6. Scan the rebased tree (`git ls-tree -r --name-only HEAD`) for AI-tool files,
   for environment files other than `.env.example` and for `docker-compose*.yml`
   or `compose*.yml`, and confirm none leaked in (G35, R202, G34).
6b. Scan the outgoing diff for comments in every language
    (`git diff -U0 <institutional-branch> HEAD -- '*.sql' '*.sh' '*.yml' '*.ts' '*.tsx' '*.mjs'`,
    added lines starting with `--`, `#` but not `#!`, `//` or `/*`), confirm each hit by
    reading it, and check `git diff --name-only <institutional-branch> HEAD -- .gitlab-ci.yml`
    is empty (G37, G34).
7. Write the commit message as a title plus compact plain lines, one per change, without dashes or folder prefixes, with
   the new environment variable (default and when it turns on) on the last line.
8. Re-run the project's real test/lint/typecheck gate on the rebased tip before
   pushing; a rebase can shift context even when content matches.
9. Confirm with the user, then force-push only the branch just rebased to the
   institutional remote — this rewrites remote history, so it is never silent.

## Output Contract

Before pushing: state (a) which institutional branch this rebases onto, (b) the
exact file list in the rebased diff, (c) confirmation that no AI-tool file, no
environment file other than `.env.example` and no `docker-compose*.yml` is present
(R202, G34), and (d) confirmation that the comment scan and the pipeline check came back
empty (G37, G34). After pushing: report the resulting branch name and the commit SHA. Do not
create a merge request or mention its link.
