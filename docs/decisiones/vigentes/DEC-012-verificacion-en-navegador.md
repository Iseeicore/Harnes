---
id: DEC-012
version: 1
status: vigente
date: 2026-12-09
validated_by: Cesar Antonio
previous: none
replaced_by: none
---

# DEC-012 — Verificación en el navegador

## Decisión
El harness incluye la skill `verificar-en-navegador`. Define cuándo y para qué se controla el navegador: verificar cambios de UI, reproducir bugs de frontend y dejar evidencia. Cómo se usan las herramientas lo define la skill de navegador propia de cada agente (en Claude Code, `claude-in-chrome`).

## Por qué
Un cambio de frontend no está verificado hasta que se observa en un navegador real, y cada agente expone herramientas de navegador distintas.

## Alcance
Proyectos con frontend.

## Consecuencias
- Si el agente no tiene herramienta de navegador, se usa una prueba e2e automatizada o se le pide al usuario que verifique.
- La sesión en el navegador no reemplaza la prueba de regresión automatizada.
- No se ingresan credenciales ni datos de pago o personales.

## Preguntas pendientes
Ninguna.
