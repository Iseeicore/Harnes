---
id: DEC-009
version: 1
status: sustituida
date: 2026-12-09
validated_by: Cesar Antonio
previous: none
replaced_by: ../vigentes/DEC-009-controles-de-calidad.md
---

# DEC-009 — Controles de calidad en GitLab y GitHub

## Decisión
En las dos plataformas:

| Control | Qué corre |
|---------|-----------|
| pre-commit | Formato, lint, typecheck y pruebas unitarias rápidas |
| pre-push | Suite completa con cobertura |
| Cobertura | Nunca baja del valor actual del repo; el umbral vive en la configuración de pruebas |
| CI | Pipeline de pruebas obligatorio, con los mismos scripts que los hooks |

Si el repo no tiene herramienta de hooks, se usa lefthook.

## Por qué
Los pipelines de pruebas deben estar activos en las dos plataformas, y la cobertura debe medirse para detectar retrocesos.

## Alcance
Todos los repositorios del usuario.

## Consecuencias
- En GitLab, `.gitlab-ci.yml` pertenece a Infraestructura: si falta la etapa de pruebas se propone y se reporta como bloqueo.
- Skill: `entrega-por-plataforma`.

## Preguntas pendientes
- `guardia-push.mjs` en GitHub protege solo `main` y toma `main` como base; según DEC-007 también debería proteger `develop` y `release/*` con base `develop`.
