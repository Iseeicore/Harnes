---
id: DEC-008
version: 1
status: vigente
date: 2026-12-09
validated_by: Cesar Antonio
previous: none
replaced_by: none
---

# DEC-008 — Restricciones propias de GitLab

## Decisión
Se mantienen solo en GitLab: un commit por rama desde la punta de `develop`, sin archivos de herramientas de IA y sin `.md` fuera de la lista permitida. GitHub no tiene estas restricciones.

## Por qué
GitLab es el remoto institucional y debe recibir un historial limpio y sin rastros de herramientas.

## Alcance
Push a remotos GitLab (`gitlab`, `git.minsa.gob.pe`).

## Consecuencias
- El informe `Vaults-codigo-depurados/Auditoria/Informe.md:47`, que retiraba estas reglas, queda superado por esta decisión.
- Se conservan `guardia-push.mjs` y la skill `gitlab-rebase-push` como están.

## Preguntas pendientes
Ninguna.
