---
name: verificar-en-navegador
description: "Trigger: probar en el navegador, verificar la UI, reproducir bug de frontend, revisar consola, ver la pagina, capturar evidencia. Use browser control to verify or reproduce frontend behavior with evidence."
license: Apache-2.0
metadata:
  author: "cesar-antonio"
  version: "1.0"
---

## Activation Contract

Load when a frontend change must be verified in a real browser, when a frontend bug must be reproduced,
or when the user asks to check a page. Skip for backend-only work: test it with HTTP requests instead.

## Hard Rules

- Tool mechanics come from the agent's own browser skill (in Claude Code: `claude-in-chrome`); load it first and follow it.
- If the agent has no browser tool, say so and fall back to an automated e2e test or ask the user to check; never claim a visual result that was not observed.
- Work only on local or test environments unless the user names another URL.
- Open a new tab; never reuse the user's tabs unless asked.
- Never type credentials, payment data, or personal data; ask the user to log in themselves.
- Never click actions that open browser dialogs (`alert`, `confirm`) or that delete or send real data without asking first.
- Stop after 2–3 failed attempts on the same step and report what failed.
- Evidence over claims: every result cites what was observed (screenshot, console message, network request, or recording).

## Decision Gates

| Goal | What to check |
|------|---------------|
| Verify a UI change | The requested behavior plus `rules/frontend.md` F1 (loading, empty, error states, no double submit) and F2 (keyboard, labels, dialog focus) for the touched screen only |
| Reproduce a frontend bug | Exact steps from the report; capture console errors and failing network requests; then continue with `corregir-con-regresion` |
| Regression evidence | Turn the reproduced steps into an automated e2e test; the browser session alone is not a regression test |
| Multi-step flow to show the user | Record it (GIF) with extra frames before and after each action |

## Execution Steps

1. Confirm the app is running and the URL to use.
2. Open a new tab and navigate.
3. Run the checks from Decision Gates; filter console output by a pattern instead of reading all of it.
4. Report with Hecho / Falta / Bloqueo: steps taken, what was observed, evidence, what could not be verified.

## Output Contract

- URL, steps, observed result per check, console errors, failing requests, evidence files, and items left unverified.

## References

- `rules/frontend.md` — F1 and F2 checks.
- `skills/corregir-con-regresion/SKILL.md` — bug flow after reproduction.
