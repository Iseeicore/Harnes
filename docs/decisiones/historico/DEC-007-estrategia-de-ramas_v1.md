---
id: DEC-007
version: 1
status: sustituida
date: 2026-12-09
validated_by: Cesar Antonio
previous: none
replaced_by: ../vigentes/DEC-007-estrategia-de-ramas.md
---

# DEC-007 — Estrategia de ramas

## Decisión
Todos los repositorios usan tres ramas permanentes y ramas de trabajo cortas:

| Rama | Uso |
|------|-----|
| `main` | Solo lo que está correcto y aprobado. |
| `develop` | Entorno de desarrollo. Base de todo cambio. |
| `release/X.Y.Z` | Versiones que cumplen los estándares; se crean cuando hay una versión aprobada. |
| `fix/<slug>`, `feat/<slug>`, `chore/<slug>` | Ramas de trabajo que salen de `develop` y vuelven a `develop`. `chore/` se usa para cargas iniciales y cambios puntuales sin comportamiento nuevo. |

## Por qué
`main` siempre refleja algo correcto, y cada cambio queda aislado y revisable.

## Alcance
Todos los proyectos del usuario.

## Consecuencias
- Nunca se hace commit directo en `main` ni en `develop`.
- En este repositorio, `main` arranca vacío (commit inicial vacío) y `release/0.0.0` todavía no existe.

## Preguntas pendientes
Ninguna.
