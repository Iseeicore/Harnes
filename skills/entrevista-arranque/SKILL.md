---
name: entrevista-arranque
description: "Trigger: nuevo proyecto, nuevo modulo, arrancar, antes de escribir codigo, que hacemos ahora, que arquitectura. Interview the user one question at a time before any code: goal, directory, architecture, data contract."
license: Apache-2.0
metadata:
  author: "cesar-antonio"
  version: "1.0"
---

## Activation Contract

Load before writing code for a new project, module, service, or endpoint, or when the user asks what to do next.
Skip for point fixes inside an already decided structure.

## Hard Rules

- No code until every applicable question below has an answer.
- One question per message, then STOP. Format: question + table `Opción | Qué ganás | Qué perdés`, recommended option marked ⭐, close with `Respondé 1 o 2` (or the option count).
- Inspect before asking: read the repo, `docs/decisiones/vigentes/`, and the DB schema if one exists; never ask what the evidence already answers.
- Record every answer as a decision in `docs/decisiones/vigentes/DEC-NNN-slug.md` (template: `assets/decision.md`).
- Principles in `references/principios.md` apply to every change; they are triggers, proportional to the change, never a reason to expand scope.

## Decision Gates

| Question | Ask when |
|----------|----------|
| 1. Goal: what is the next concrete outcome | Always |
| 2. Directory: current one or a new one | Always |
| 3. Architecture: layered, hexagonal, MVC, MVVM, clean, screaming | New project or module with no `vigente` decision |
| 4. Data contract: minimal fields for request DTO, response DTO and interface | Endpoint or data exchange |
| 5. Error codes and HTTP status for the new cases | Endpoint |
| 6. API version folder (`v1`, `v2`) and how the framework maps it | New API or breaking change |

## Execution Steps

1. Read existing evidence (repo tree, decisions, DB schema).
2. Ask the next applicable question from Decision Gates, in order. STOP.
3. On answer, write the decision record, then ask the next one.
4. When all answers exist, report with **Hecho / Falta / Bloqueo** and only then start implementing.

## Output Contract

- Each turn: one question in the table format, or a Hecho/Falta/Bloqueo report.
- Final: list of decision files created.

## References

- `references/principios.md` — SOLID, REST, DDD, OOP, DTO, errors, Swagger, versioning rules.
- `assets/decision.md` — decision record template.
