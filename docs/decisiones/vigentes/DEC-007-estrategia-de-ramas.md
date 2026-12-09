---
id: DEC-007
version: 2
status: vigente
date: 2026-12-09
validated_by: Cesar Antonio
previous: ../historico/DEC-007-estrategia-de-ramas_v1.md
replaced_by: none
---

# DEC-007 — Estrategia de ramas

## Decisión
Todos los repositorios usan tres ramas permanentes y ramas de trabajo cortas:

| Rama | Uso |
|------|-----|
| `main` | Solo lo que está correcto y aprobado. |
| `develop` | Entorno de desarrollo. Base de todo cambio. |
| `release/X.Y.Z` | Versiones que cumplen los estándares; se crean cuando hay una versión aprobada. |
| `fix/<slug>`, `feat/<slug>`, `chore/<slug>` | Ramas de trabajo que salen de `develop`. `chore/` se usa para cargas iniciales y cambios puntuales sin comportamiento nuevo. |

Cómo entran los cambios:
- Rama de trabajo → `develop`: siempre por pull request (o merge request en GitLab).
- `develop` → `main`: por pull request, solo cuando el usuario lo indica o considera que está suficiente. El agente no lo propone por su cuenta.

## Por qué
`main` siempre refleja algo correcto, y cada cambio queda aislado y revisable.

## Alcance
Todos los proyectos del usuario.

## Consecuencias
- Nunca se hace commit ni push directo en `main`, `develop` ni `release/*`; la guardia de push lo bloquea en GitHub y en GitLab.
- En este repositorio, `main` arrancó con un commit vacío y `release/0.0.0` todavía no existe.

## Preguntas pendientes
Ninguna.

## Cambios respecto de v1
Todo cambio entra por pull request, y `develop` → `main` solo cuando el usuario lo indica.
