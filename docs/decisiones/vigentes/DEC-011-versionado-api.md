---
id: DEC-011
version: 1
status: vigente
date: 2026-12-09
validated_by: Cesar Antonio
previous: none
replaced_by: none
---

# DEC-011 — Versionado de APIs

## Decisión
- El código se versiona por carpetas: `api/v1/<feature>/`, `api/v2/<feature>/`.
- El cliente ve la versión en la ruta pública: `/api/v1/...`. La carpeta y la ruta siempre coinciden.
- El prefijo de la ruta se declara una sola vez por versión (router, módulo o blueprint), nunca repetido en cada controlador.

## Por qué
Las carpetas organizan el código, pero no le indican la versión al cliente (vault BE04, Guía HTTP). La versión en la ruta se prueba fácil desde el navegador y desde Swagger.

## Alcance
Todos los proyectos con API HTTP.

## Consecuencias
- El mecanismo depende del framework. Antes de implementar se consulta la documentación vigente del framework y se registra en el proyecto una decisión con el mecanismo elegido.
- Resuelve la pregunta pendiente de DEC-010.
- Regla aplicada en la skill `entrevista-arranque` (`references/principios.md`).

## Preguntas pendientes
Ninguna.
