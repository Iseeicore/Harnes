# OKF Conventions for Project Knowledge

Based on Open Knowledge Format v0.1: a bundle is a directory of markdown files, one concept per file, YAML frontmatter with a required `type`, the file path as identity, and standard markdown links between concepts.

## Layout

```
docs/knowledge/
  index.md          # type: index — map of everything that exists
  log.md            # type: log — append-only history
  decisions/NNNN-slug.md
  features/slug.md
  constraints/slug.md
```

Global catalog (`~/.claude/knowledge-catalog/`, its own Git repo):

```
index.md
log.md
capabilities/slug.md
```

## Types

| type | Purpose |
|------|---------|
| `index` | Entry point; links every record grouped by type |
| `log` | Dated one-line entries, newest last, never edited |
| `decision` | A choice with context, alternatives, and consequences |
| `feature` | A capability of this project: where it lives, how to use it |
| `constraint` | A restriction: legal, infra, institutional, technical |
| `capability` | Catalog entry pointing to a reusable feature in some project |

## Frontmatter fields

- Required: `type`, `title`, `status`, `created` (YYYY-MM-DD).
- Optional: `description`, `tags`, `updated`, `supersedes`, `superseded_by`, `related`, `source`, `owner`.

## Status values

- decision: `proposed` | `accepted` | `superseded` | `rejected`
- feature: `planned` | `in-progress` | `done` | `deprecated` | `inferred`
- constraint: `active` | `lifted`
- capability: `active` | `deprecated`

`inferred` means it was reconstructed from code in a legacy project and is not yet confirmed by the user.

## Naming and linking

- kebab-case file names; decisions are zero-padded and sequential (`0001-`, `0002-`).
- Use relative markdown links: `[JWT auth](../decisions/0003-jwt-auth.md)`.
- Code references use repo-relative paths with an optional line: `src/auth/login.ts:42`.

## log.md line format

```
- 2026-10-25 · decision · [0003 JWT auth](decisions/0003-jwt-auth.md) · accepted
```

## Reading another branch

```
git show <branch>:docs/knowledge/index.md
git ls-tree -r --name-only <branch> -- docs/knowledge
git diff <base>..<branch> -- docs/knowledge
```
