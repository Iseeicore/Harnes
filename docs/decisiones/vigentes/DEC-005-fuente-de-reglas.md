---
id: DEC-005
version: 1
status: vigente
date: 2026-12-09
validated_by: Cesar Antonio
previous: none
replaced_by: none
---

# DEC-005 — Fuente de las reglas globales

## Decisión
Las reglas globales viven en `C:\proyectos\harness\rules\`, versionadas con git. Cada proyecto agrega `.harness/rules/` solo para sus excepciones.

## Por qué
Una sola fuente con historial de cada cambio y respaldo en GitHub.

## Alcance
Todas las reglas que heredan los proyectos gobernados por el harness.

## Consecuencias
Cambiar una regla global requiere un commit en el repo del harness.

## Preguntas pendientes
Ninguna.
