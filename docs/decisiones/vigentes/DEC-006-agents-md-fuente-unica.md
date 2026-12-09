---
id: DEC-006
version: 1
status: vigente
date: 2026-12-09
validated_by: Cesar Antonio
previous: none
replaced_by: none
---

# DEC-006 — AGENTS.md como fuente única de instrucciones

## Decisión
`AGENTS.md` es el único archivo con instrucciones para agentes. Los demás solo lo importan:

| Agente | Archivo | Contenido |
|--------|---------|-----------|
| Codex y otros compatibles | `AGENTS.md` | Lo leen de forma nativa |
| Claude Code | `CLAUDE.md` | `@AGENTS.md` |
| Gemini CLI | `GEMINI.md` | `@./AGENTS.md` (alternativa: `context.fileName` en `settings.json`) |

## Por qué
AGENTS.md es un estándar abierto entre agentes. Con una sola fuente, las reglas no se contradicen entre archivos.

## Alcance
Todos los proyectos gobernados por el harness.

## Consecuencias
- `harness sync` escribe solo `AGENTS.md` y verifica que `CLAUDE.md` y `GEMINI.md` contengan la importación.
- Lo específico de un agente se agrega debajo de la importación, nunca reemplazándola.

## Preguntas pendientes
Ninguna.
