---
id: DEC-010
version: 1
status: vigente
date: 2026-12-09
validated_by: Cesar Antonio
previous: none
replaced_by: none
---

# DEC-010 — Reglas por ámbito tomadas del vault

## Decisión
Se incorporan 15 prácticas de `Vaults-codigo-depurados`, separadas por ámbito:

| Archivo | Reglas |
|---------|--------|
| `rules/ambos.md` | A1–A9: entrada externa, secretos, configuración, diagnóstico, no simular éxito, tiempo, autorización, timeouts y reintentos, informe de verificación |
| `rules/backend.md` | B1–B4: listados acotados, consultas seguras, transacciones e idempotencia, migraciones inmutables |
| `rules/frontend.md` | F1–F2: estados de UI y doble envío, accesibilidad mínima |

## Por qué
Cubren riesgos que R1–R12 no tenían. El resto del vault ya estaba cubierto o era ruido.

## Alcance
Un repo de backend carga `ambos.md` + `backend.md`; uno de frontend, `ambos.md` + `frontend.md`.

## Consecuencias
`harness sync` debe detectar el tipo de repo y renderizar en `AGENTS.md` solo los archivos que aplican.

## Preguntas pendientes
- El vault (BE04, Guía HTTP) advierte que las carpetas organizan el código pero no le indican la versión al cliente: el versionado por carpetas de R9 necesita además la versión en la ruta pública (`/api/v1`).
