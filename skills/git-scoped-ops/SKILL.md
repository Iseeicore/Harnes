---
name: git-scoped-ops
description: "Trigger: any git command that can replace or discard file content across more than the files this task owns — checkout from another ref, restore, reset, clean, or a broad add before commit. Protects uncommitted work that belongs to a different, unrelated task from being silently destroyed."
license: MIT
metadata:
  author: cesar-huayaney
  version: "1.0"
---

## Activation Contract

Load before running any git command whose effect is "make the working tree (or
some part of it) look like `<some-other-ref>`" — `git checkout <ref> -- <path>`,
`git restore --source <ref> <path>`, `git reset --hard`, `git clean`, or a stash
pop/apply onto a dirty tree. Also load before any broad staging command
(`git add -A`, `git add .`) when the repo has uncommitted changes from more than
one logical task in flight.

## Why this exists

On 2026-10-03, working in a project repository hosted on the institutional GitLab host, a `git checkout main -- .`
was run to (wrongly) try to "switch back" to a branch — but the session had
never actually left that branch. The command overwrote the entire working tree
with `main`'s version of every tracked file, including four files
(`lib/fsm/flows/cita/steps/identity.ts`, `lib/integrations/<institution>/wire.ts`,
`lib/fsm/flows/cita/pilot-scope.ts`, `prisma/schema.prisma`) that had real,
unrelated, never-committed edits sitting in the tree from a separate, unfinished
task. Those edits had no commit, stash, or index entry anywhere — git had no
object to recover them from. The user had to manually reconstruct the content
from another open session. This was avoidable: `git status` before the command
would have shown the at-risk files, and scoping the command to only the paths
the current task owns would have left them untouched.

## Hard Rules

- **Before any command that can overwrite tracked file content from another
  ref (`checkout -- <path>`, `restore`, `reset --hard`, `clean -f`, a stash
  apply onto a dirty tree), run `git status --short` first.** If it lists any
  file this task did not itself modify, stop and account for every one of
  them before proceeding — don't run the command and check the damage after.
- **Never target `.` (the whole working tree) with a command that pulls
  content from another ref, unless `git status` is already clean.** Scope it
  to the exact paths the current task owns:
  `git checkout <ref> -- path/one.ts path/two.ts`, never
  `git checkout <ref> -- .`.
- **"Switch back to a branch" is not an undo.** If a mistake happened without
  changing `HEAD` (e.g. a stray `checkout <ref> -- .`), re-checking out the
  current branch does nothing — `HEAD` never moved. The fix is `git reset
  --hard HEAD` (restores *committed* content on the current branch) or, for
  uncommitted content that was overwritten, there usually is no fix: say so
  plainly instead of suggesting a branch switch as a remedy.
- **Unrelated uncommitted work is not yours to move, stage, commit, or
  overwrite as a side effect of your own task.** If it's in the way (e.g. a
  broad `git add` would sweep it in), stage and operate on explicit file
  paths/directories instead of `-A`/`.`, and verify with `git status` after
  staging that only the intended files are staged.
- **If uncommitted work with no commit/stash backing is about to be affected
  by any command, stop and ask before running it** — confirm the user has
  it safely elsewhere (another editor tab, another session, a pasted copy)
  or wants it committed/stashed first. Do not proceed on the assumption it's
  "probably fine."

## Decision Gates

| Situation | Action |
|---|---|
| About to run `checkout`/`restore`/`reset --hard`/`clean` | Run `git status --short` first; if it's not clean, scope the command to exact paths or stop and ask |
| `git status` shows files unrelated to the current task | Identify whose work it is and whether it's backed by a commit/stash; if not, treat it as irrecoverable and protect it explicitly |
| Tempted to use `git checkout <ref> -- .` or `git restore .` | Replace `.` with the explicit list of paths this task touches |
| A mistake happened and `HEAD` never moved | Don't suggest "switch back to the branch" as the fix — it's a no-op; use `git reset --hard HEAD` for committed content, or say plainly that uncommitted content has no recovery path |
| About to run a broad `git add -A`/`git add .` before commit | Stage explicit paths instead when unrelated uncommitted changes are present; confirm with `git status` that staging matches intent |
| Uncommitted, unbacked work would be affected by the planned command | Stop and ask before running it — don't assume it's safe |

## Output Contract

Before running any in-scope command: state what `git status` currently shows,
which files (if any) belong to a different task, and confirm the command is
scoped to exclude them. If the command can't be scoped and unrelated
uncommitted work is present, stop and ask instead of running it.
