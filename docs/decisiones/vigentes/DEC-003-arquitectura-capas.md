---
id: DEC-003
version: 1
status: vigente
date: 2026-12-08
validated_by: Cesar Antonio
previous: none
replaced_by: none
---

# DEC-003 — Arquitectura: capas

## Decisión
El harness usa arquitectura en capas: `cmd` → `service` → `repository`, más `model`.

## Por qué
Es más simple de arrancar y de leer. Se evaluó hexagonal y no se eligió.

## Alcance
La estructura del código de la CLI del harness.

## Consecuencias
- Sumar un agente nuevo (Codex, Gemini) toca la capa `repository` y el servicio `sync`.
- Los servicios dependen de interfaces del repository para que las reglas se prueben sin git.

## Preguntas pendientes
Ninguna.
