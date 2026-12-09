---
name: knowledge-first
description: "Trigger: nuevo requerimiento, nueva feature, cambiar arquitectura, ya tenemos, decision, restriccion. Check project docs, engram and global catalog before building; record decisions in OKF markdown."
license: Apache-2.0
metadata:
  author: "cesar-antonio"
  version: "1.0"
---

## Activation Contract

Load when the user:
- asks for a new requirement, feature, module, integration, or data/schema change;
- asks to change architecture, stack, or a cross-cutting pattern;
- makes or reverses a decision, or states a restriction;
- asks "do we already have X", "where is X", or what a project offers.

Skip for trivial edits and questions unrelated to project capabilities.

## Hard Rules

- Read before building: never propose implementing a capability before Step 2 is complete.
- Markdown in Git is the source of truth; engram is the index. If they disagree, the markdown wins and engram gets updated.
- Never rewrite an accepted decision. Supersede it: new decision with `supersedes`, old one gets `status: superseded` and `superseded_by`.
- `log.md` is append-only.
- Every record has YAML frontmatter with `type` (OKF). Path is identity: kebab-case; decisions are `decisions/NNNN-slug.md`.
- Never copy code from another repo until the user approves the source project and stack; record provenance in the feature doc.
- Never store secrets, credentials, tokens, or personal data.
- Knowledge never reaches GitLab: it lives locally and on GitHub only. The `reglas-git/guardia-push.mjs` hook blocks any GitLab push whose tree contains `docs/knowledge/` or `openspec/`.

## Decision Gates

| Situation | Action |
|-----------|--------|
| Knowledge dir missing, new project | Ask once to bootstrap from `assets/`; then create it |
| Repo has a GitLab remote and no GitHub remote | Add `docs/knowledge/` to `.git/info/exclude` at bootstrap; never commit it |
| Repo has GitLab and GitHub remotes | Commit knowledge on GitHub branches only; `gitlab-rebase-push` strips it from the GitLab commit |
| Knowledge dir missing, legacy project | Offer to seed `index.md` from code (CodeGraph); mark records `status: inferred` |
| Capability exists in this project | Reply EXISTS with doc path and code location; do not duplicate |
| Capability exists in another project | Present project, stack, strengths, tools; ask whether to reuse |
| Not found anywhere | Continue with normal routing; create the feature doc before the first code edit |
| Architecture change | List decisions in scope and which ones would be superseded |
| User names a branch or folders | Read only those (`git show <branch>:<path>`, `git ls-tree -r <branch> -- <path>`) |

## Execution Steps

1. Resolve root with `git rev-parse --show-toplevel`. Knowledge dir is `docs/knowledge/` unless the project's CLAUDE.md or AGENTS.md names another path.
2. Recall in order: read `index.md`, then only the linked records relevant to the request; `mem_search` in the current project; read `~/.claude/knowledge-catalog/index.md` and `mem_search` with `all_projects: true`.
3. Answer from evidence using the Decision Gates; cite paths.
4. When a decision, feature, or restriction is settled: copy the matching template from `assets/`, fill it, link it from `index.md`, append one line to `log.md`.
5. `mem_save` with `type: decision` or `architecture`, `topic_key: knowledge/<type>/<slug>`, and the record path in `**Where**`.
6. If the capability is reusable across projects, create or update `~/.claude/knowledge-catalog/capabilities/<slug>.md`, add its line to the catalog `index.md` and `log.md`, and commit in that repo.

## Output Contract

- First line: `EXISTS here`, `EXISTS in <project>`, or `NEW`, followed by evidence paths.
- After writing: files created or updated, and the engram `topic_key`.

## References

- `references/okf-conventions.md` — frontmatter fields, statuses, naming, linking.
- `assets/` — templates: `index.md`, `log.md`, `decision.md`, `feature.md`, `constraint.md`, `capability.md`.
