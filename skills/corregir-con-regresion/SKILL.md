---
name: corregir-con-regresion
description: "Trigger: bug, error, fallo, se rompio, no funciona, fix, corregir, regresion. Investigate root cause, reproduce, make a point fix, and lock it with a regression test from the real failure."
license: Apache-2.0
metadata:
  author: "cesar-antonio"
  version: "1.0"
---

## Activation Contract

Load when a bug is reported or found, before touching code.
For 3+ issues sharing a subsystem, use `systemic-issue-triage` first, then this skill per root cause.

## Hard Rules

- Reproduce before fixing. No reproduction = no fix; ask the user for exact input, data, and steps.
- Fix the root cause with a point change in the affected block. No refactor in the same change.
- Every fix ships with a regression test built from the REAL failure case (same input, same data shape).
- The regression test must FAIL on the unfixed code and PASS after the fix. Run it both ways and report both results.
- Forbidden as regression tests: smoke tests, "it renders/returns 200" tests, tests that mirror the implementation.
- Test behavior through the public surface (endpoint, function contract, UI behavior), not internals.
- Name the test with the bug ID: `BUG-NNN <what broke>`.
- Never delete, skip, or weaken a regression test without an explicit user decision recorded in `docs/decisiones/`.
- Search the repo for the same pattern; fix siblings in the same pass or list them with the reason.
- Every bug gets a record in `docs/bugs/BUG-NNN-slug.md` (template: `assets/bug.md`) in the same change.

## Decision Gates

| Situation | Action |
|-----------|--------|
| Cannot reproduce | Stop; ask for exact input and environment |
| Test passes on unfixed code | The diagnosis is wrong; strengthen the test until it fails |
| Fix needs a change of business rule | Stop; ask for a decision (`entrevista-arranque` format) |
| Fix touches more files | Allowed only if each file is necessary for this root cause; say why per file |
| A previous regression test now fails | The change broke a fixed bug; revert or redesign, never edit the test |

## Execution Steps

1. Collect symptom, input, environment, expected vs actual.
2. Reproduce; locate the exact file and line; name the root cause.
3. Write the regression test; run it; confirm it FAILS.
4. Apply the point fix; run it; confirm it PASSES; run the full regression suite.
5. Search for sibling occurrences.
6. Write `docs/bugs/BUG-NNN-slug.md`; add one line to `docs/lessons.md` (pattern → rule).
7. Report with Hecho / Falta / Bloqueo.

## Output Contract

- Root cause (file:line), fix diff summary, test path, fail-before and pass-after evidence, siblings found, bug record path.

## References

- `assets/bug.md` — bug record template.
