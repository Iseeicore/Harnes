---
id: DEC-008
version: 2
status: vigente
date: 2026-12-09
validated_by: Cesar Antonio
previous: ../historico/DEC-008-restricciones-gitlab_v1.md
replaced_by: none
---

# DEC-008 — Restricciones propias de GitLab

## Decisión
Se mantienen solo en GitLab: un commit por rama desde la punta de `develop`, sin archivos de herramientas de IA y sin `.md` fuera de la lista permitida. GitHub no tiene estas restricciones.

## Por qué
GitLab es el remoto institucional y debe recibir un historial limpio y sin rastros de herramientas.

## Alcance
Push a remotos GitLab: URL con `gitlab` o host registrado en `plataformas.local.json` (archivo local, no se sube).

## Consecuencias
- El informe `Vaults-codigo-depurados/Auditoria/Informe.md:47`, que retiraba estas reglas, queda superado por esta decisión.
- Se conservan las reglas de `guardia-push.mjs` y la skill `gitlab-rebase-push`; solo cambia cómo se reconoce el remoto GitLab.

## Preguntas pendientes
Ninguna.

## Cambios respecto de v1
El host institucional ya no se escribe en el código ni en este repositorio: se reconoce por `gitlab` en la URL o por el registro local `plataformas.local.json` (ver DEC-013).
