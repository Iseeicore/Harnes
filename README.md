# Harnes

## Qué es

Un arnés portable para trabajar con agentes de código (por ejemplo, Claude Code). Reúne en un solo repositorio las reglas, las skills propias, los hooks de git y las decisiones que hacen que el agente trabaje igual en cualquier máquina y en cualquier proyecto. Se apoya en gentle-ai, que instala la base (memoria, flujo SDD y skills comunes); este repositorio agrega lo propio encima.

## Estructura

| Carpeta | Contenido |
|---------|-----------|
| `docs/` | Plan del arnés (`PLAN.md`) y decisiones (`decisiones/`). |
| `rules/` | Reglas de trabajo por ámbito: `ambos.md`, `backend.md`, `frontend.md`. |
| `skills/` | Skills propias, listas para copiar a `~/.claude/skills/`. |
| `hooks/` | Guardias de git: `reglas-git/` (lógica y pruebas) y `git-global/` (hooks que apuntan a esa lógica). |

## Requisitos

- Go 1.25.10 o superior.
- Node.js.
- git y gh (GitHub CLI).
- Un agente compatible, por ejemplo Claude Code.

## Instalación en una máquina nueva

**1. Instalar gentle-ai.**

| Sistema | Comando |
|---------|---------|
| Windows | `go install github.com/gentleman-programming/gentle-ai/v5/cmd/gentle-ai@v5.2.0` |
| macOS | `brew install gentleman-programming/tap/gentle-ai` |
| macOS / Linux | `curl -fsSL https://raw.githubusercontent.com/Gentleman-Programming/gentle-ai/main/scripts/install.sh \| bash` |

Con `go install`, la carpeta de binarios de Go (`go env GOPATH` + `/bin`) debe estar en el `PATH`.

Luego:

```sh
gentle-ai          # elige agentes, componentes y persona; instala engram
gentle-ai doctor   # revisión de solo lectura
```

**2. Clonar el repositorio.**

```sh
git clone <url-del-repositorio> harness
cd harness
```

**3. Copiar las skills.**

```sh
cp -r skills/* ~/.claude/skills/
```

**4. Copiar los hooks y activarlos.**

```sh
mkdir -p ~/.claude/hooks
cp -r hooks/* ~/.claude/hooks/
cp ~/.claude/hooks/reglas-git/plataformas.local.example.json ~/.claude/hooks/reglas-git/plataformas.local.json
git config --global core.hooksPath ~/.claude/hooks/git-global
```

Edita `plataformas.local.json` con el host de tu plataforma institucional, o deja la lista `gitlab` vacía si no tienes una (ver [Plataforma institucional](#plataforma-institucional)).

**5. Registrar la guardia del agente.** En `~/.claude/settings.json`, reemplazando `<HOME>` por tu carpeta de usuario:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "command",
            "command": "node \"<HOME>/.claude/hooks/reglas-git/guardia-bash.mjs\"",
            "timeout": 45
          }
        ]
      }
    ]
  }
}
```

**6. Verificar.**

```sh
cd ~/.claude/hooks/reglas-git && node --test reglas.test.mjs
gentle-ai doctor
```

## Skills

| Origen | Skills |
|--------|--------|
| gentle-ai (las instala él) | `sdd-*`, `judgment-day`, `skill-creator`, `work-unit-commits`, `branch-pr`, `systemic-issue-triage`, entre otras. |
| Este repositorio | Las de la tabla siguiente. |

| Skill | Para qué sirve |
|-------|----------------|
| `corregir-con-regresion` | Corrige un bug desde su causa y lo fija con una prueba de regresión. |
| `entrega-por-plataforma` | Aplica las reglas de entrega según la plataforma del remoto (GitHub o GitLab). |
| `entrevista-arranque` | Entrevista al usuario, una pregunta a la vez, antes de escribir código. |
| `git-scoped-ops` | Evita que un comando git amplio borre trabajo sin commit de otra tarea. |
| `gitlab-rebase-push` | Sube a GitLab un solo commit sobre la punta real de la rama, sin archivos de IA. |
| `knowledge-first` | Revisa la documentación y la memoria antes de construir algo nuevo y registra decisiones. |
| `swagger-openapi-bootstrap` | Configura o mejora la documentación OpenAPI/Swagger de un backend. |
| `validacion-en-backend` | Exige que toda validación y regla de negocio viva en el backend. |
| `verificar-en-navegador` | Verifica o reproduce comportamiento de frontend en el navegador, con evidencia. |

Las skills propias de un proyecto concreto no forman parte del arnés: viven en ese proyecto.

## Ramas

- Ramas permanentes: `main` (solo lo correcto y aprobado), `develop` (base de todo cambio) y `release/X.Y.Z`.
- Ramas de trabajo: `fix/<slug>`, `feat/<slug>`, `chore/<slug>`, siempre desde `develop`.
- Todo cambio entra por pull request.
- `develop` → `main` solo cuando el dueño del repositorio lo decide.

## Plataforma institucional

GitLab tiene reglas más estrictas que GitHub (un commit por rama, sin archivos de IA, sin `.md` fuera de la lista permitida). La guardia reconoce GitLab de dos formas:

1. La URL del remoto contiene `gitlab`.
2. El host está registrado en `~/.claude/hooks/reglas-git/plataformas.local.json`.

Ese archivo es local: está en `.gitignore` y nunca se sube, para que este repositorio público no lleve datos institucionales. Formato (ver `plataformas.local.example.json`):

```json
{ "gitlab": [ { "host": "git.institucion.example", "institucion": "Nombre", "registrado": "YYYY-MM-DD" } ] }
```

Si haces push a un remoto que no es GitHub ni un GitLab reconocido:

- La guardia del agente pregunta antes de seguir.
- El agente te pregunta si ese host es la plataforma institucional. Si respondes que sí, lo agrega a `plataformas.local.json` y lo guarda en su memoria.
- El hook real `pre-push` solo muestra un aviso y no bloquea.

## Reglas para los agentes (Fase 0)

`AGENTS.md` es la única fuente de instrucciones. Se arma concatenando las reglas según el tipo de proyecto:

| Proyecto | Archivos |
|----------|----------|
| Backend | `rules/nucleo.md` + `rules/ambos.md` + `rules/backend.md` |
| Frontend | `rules/nucleo.md` + `rules/ambos.md` + `rules/frontend.md` |
| Herramienta sin API ni UI (como este repo) | `rules/nucleo.md` + `rules/ambos.md` |

En la raíz del proyecto (ejemplo para backend, con el repo clonado en `~/proyectos/harness`):

```bash
H=~/proyectos/harness
{ printf '<!-- Generated from harness rules. Edit the rules, then regenerate. -->\n\n'
  cat "$H/rules/nucleo.md"; echo; cat "$H/rules/ambos.md"; echo; cat "$H/rules/backend.md"; } > AGENTS.md
printf '@AGENTS.md\n' > CLAUDE.md      # Claude Code
printf '@./AGENTS.md\n' > GEMINI.md    # Gemini CLI
```

Si el proyecto ya tiene un `CLAUDE.md` propio, se agrega `@AGENTS.md` en la primera línea en lugar de reemplazarlo. Durante la semana de prueba, cada evento se anota en [docs/fase-0/bitacora.md](docs/fase-0/bitacora.md). La CLI (`harness sync`) automatizará este paso en la Fase 1.

## Más información

- [Plan del arnés](docs/PLAN.md)
- [Decisiones](docs/decisiones/)
