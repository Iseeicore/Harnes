---
id: DEC-013
version: 1
status: vigente
date: 2026-12-09
validated_by: Cesar Antonio
previous: none
replaced_by: none
---

# DEC-013 — Plataforma institucional en un registro local

## Decisión
Los hosts de la plataforma institucional (GitLab) se registran solo en `hooks/reglas-git/plataformas.local.json`, en la máquina de cada persona. Ese archivo está en `.gitignore` y nunca se sube. Formato:

```json
{ "gitlab": [ { "host": "git.institucion.example", "institucion": "Nombre", "registrado": "YYYY-MM-DD" } ] }
```

Cuando un push va a un remoto que no es GitHub ni un GitLab reconocido, la guardia de push pregunta en lugar de dejar pasar. El agente le pregunta al usuario si ese host es la plataforma institucional; si lo es, lo agrega al registro local y lo guarda en su memoria.

## Por qué
Este repositorio es público. Escribir el host institucional en el código o en la documentación expone datos de la institución. Con el registro local, el repositorio queda sin datos institucionales y cada máquina conserva sus propias reglas.

## Alcance
La guardia de push del agente (`guardia-bash.mjs`), el hook real `pre-push`, la skill `entrega-por-plataforma` y toda la documentación del repositorio.

## Consecuencias
- Una URL que contiene `gitlab` se sigue reconociendo como GitLab sin registro.
- Si el registro falta o es inválido, solo se reconoce `gitlab` en la URL; la guardia nunca falla por eso.
- Remoto desconocido: la guardia del agente pregunta; el hook real `pre-push` solo avisa y no bloquea.
- En una máquina nueva hay que crear `plataformas.local.json` a partir de `plataformas.local.example.json`.
- El historial de git conserva el host en commits anteriores a este cambio (DEC-008 v1 y la skill 1.0). Se decidió no reescribirlo: es un dominio público, no un secreto, y reescribir `develop` exigiría un force push sobre una rama protegida.

## Preguntas pendientes
Ninguna.
