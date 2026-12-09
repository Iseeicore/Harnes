import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:net";
import { validarMensaje } from "./commit-msg.mjs";
import { extraerPush, analizarPush, actualizarBase, decidirPush, construirPlataformas, leerConfigPlataformas, hostDeUrl } from "./guardia-push.mjs";
import { revisarPrePush, avisoPlataforma } from "./pre-push.mjs";
import { clasificarComandoBd } from "./guardia-bd.mjs";

const BUENO = "feat: funcion para crear administradores\n\ncrea la funcion con parametros.\nagrega el paso del DBA.";

test("acepta un commit con titulo convencional en espanol y vinetas juntas", () => {
  assert.deepEqual(validarMensaje(BUENO), []);
});

test("acepta un commit de solo titulo", () => {
  assert.deepEqual(validarMensaje("fix: el sandbox cierra la sesion\n"), []);
});

test("ignora las lineas de comentario que agrega git", () => {
  assert.deepEqual(validarMensaje(`${BUENO}\n# Please enter the commit message\n# On branch x`), []);
});

test("deja pasar merges, reverts y fixups", () => {
  for (const m of ["Merge branch 'x' into 'develop'", 'Revert "feat: algo"', "fixup! feat: algo"]) {
    assert.deepEqual(validarMensaje(m), [], m);
  }
});

test("rechaza un titulo sin tipo convencional", () => {
  assert.match(validarMensaje("cambios varios").join(), /tipo convencional/);
});

test("rechaza un titulo en ingles", () => {
  assert.match(validarMensaje("feat: add admin function").join(), /espanol/);
});

test("rechaza un titulo de mas de 100 caracteres", () => {
  assert.match(validarMensaje(`fix: ${"a".repeat(100)}`).join(), /100/);
});

test("rechaza cuerpo pegado al titulo", () => {
  assert.match(validarMensaje("fix: algo\ncambio en prisma.").join(), /linea en blanco/);
});

test("rechaza lineas en blanco dentro del cuerpo", () => {
  assert.match(validarMensaje("fix: algo\n\nuno.\n\ndos.").join(), /lineas en blanco/);
});

test("acepta un cuerpo de lineas pegadas sin guion", () => {
  assert.deepEqual(validarMensaje("fix: algo\n\nalmacen intercambiable.\nvalidador de limites."), []);
});

test("rechaza lineas del cuerpo con guion", () => {
  assert.match(validarMensaje("fix: algo\n\n- uno.").join(), /sin guion/);
});

test("rechaza lineas del cuerpo con prefijo de carpeta", () => {
  assert.match(validarMensaje("fix: algo\n\nlib/fsm: uno.").join(), /prefijo de carpeta/);
  assert.match(validarMensaje("fix: algo\n\napp/api/sandbox: uno.").join(), /prefijo de carpeta/);
});

test("rechaza la atribucion de IA", () => {
  for (const linea of ["Co-Authored-By: Claude <noreply@anthropic.com>", "Generated with Claude Code"]) {
    assert.match(validarMensaje(`${BUENO}\n${linea}`).join(), /atribucion/, linea);
  }
});

test("extrae el push y su carpeta de un comando compuesto", () => {
  const p = extraerPush('cd "C:/repo/x" && git push --force-with-lease=r:abc gitlab rama 2>&1 | tail -3', "C:/otro");
  assert.equal(p.cwd, "C:/repo/x");
  assert.deepEqual(p.args, ["--force-with-lease=r:abc", "gitlab", "rama"]);
});

test("convierte rutas estilo /c/ de git bash y entiende git -C", () => {
  assert.equal(extraerPush("git -C /c/Users/x push origin main", "C:/y").cwd, "C:/Users/x");
});

test("ignora comandos que no son push", () => {
  assert.equal(extraerPush("git status && git log -1", "C:/y"), null);
  assert.equal(extraerPush('echo "git push"', "C:/y"), null);
});

function git(cwd, ...args) {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

function repo(urlRemoto, remoto, base) {
  const dir = mkdtempSync(join(tmpdir(), "guardia-"));
  git(dir, "init", "-q", "-b", base);
  git(dir, "config", "user.email", "t@t");
  git(dir, "config", "user.name", "t");
  writeFileSync(join(dir, "a.txt"), "a");
  git(dir, "add", ".");
  git(dir, "commit", "-q", "-m", "chore: base");
  git(dir, "remote", "add", remoto, urlRemoto);
  git(dir, "update-ref", `refs/remotes/${remoto}/${base}`, "HEAD");
  git(dir, "switch", "-q", "-c", "feat-x");
  return dir;
}

function commitear(dir, archivo, mensaje) {
  mkdirSync(join(dir, archivo, ".."), { recursive: true });
  writeFileSync(join(dir, archivo), mensaje);
  git(dir, "add", ".");
  git(dir, "commit", "-q", "-m", mensaje);
}

function commitearContenido(dir, archivo, contenido, mensaje) {
  mkdirSync(join(dir, archivo, ".."), { recursive: true });
  writeFileSync(join(dir, archivo), contenido);
  git(dir, "add", ".");
  git(dir, "commit", "-q", "-m", mensaje);
}

const LEE_DOCS = 'readFileSync(path.join(ROOT, "docs", "observabilidad.md"))';

const GITLAB = "git@gitlab.example.org:grupo/proyecto.git";
const GITHUB = "git@github.com:usuario/proyecto.git";
const INSTITUCIONAL = "git@git.institucion.example:grupo/proyecto.git";
const CONFIG_INSTITUCIONAL = { gitlab: [{ host: "git.institucion.example", institucion: "Institucion de ejemplo", registrado: "2026-01-01" }] };

test("gitlab: un solo commit sano sobre develop pasa e informa plataforma, rama y base", () => {
  const dir = repo(GITLAB, "gitlab", "develop");
  commitear(dir, "b.txt", "feat: agrega b\n\narchivo nuevo.");
  const r = analizarPush({ cwd: dir, args: ["gitlab", "feat-x"] });
  assert.deepEqual(r.errores, []);
  assert.equal(r.plataforma, "GitLab");
  assert.equal(r.destino, "feat-x");
  assert.equal(r.base, "gitlab/develop");
});

test("gitlab: rechaza empujar directo a develop", () => {
  const dir = repo(GITLAB, "gitlab", "develop");
  commitear(dir, "b.txt", "feat: agrega b");
  assert.match(analizarPush({ cwd: dir, args: ["gitlab", "feat-x:develop"] }).errores.join(), /protegida/);
});

test("gitlab: rechaza mas de un commit por rama", () => {
  const dir = repo(GITLAB, "gitlab", "develop");
  commitear(dir, "b.txt", "feat: agrega b");
  commitear(dir, "c.txt", "fix: agrega c");
  assert.match(analizarPush({ cwd: dir, args: ["gitlab", "feat-x"] }).errores.join(), /un solo commit/);
});

function ramaMasterConHotfixes(dir) {
  git(dir, "switch", "-q", "-c", "master-local");
  commitear(dir, "m1.txt", "fix: hotfix uno");
  commitearContenido(dir, "docs/guia.md", "guia", "fix: hotfix dos");
  git(dir, "update-ref", "refs/remotes/gitlab/master", "HEAD");
  git(dir, "switch", "-q", "feat-x");
}

test("gitlab: un merge que trae master cuenta como un solo commit y no revisa lo que ya esta en master", () => {
  const dir = repo(GITLAB, "gitlab", "develop");
  ramaMasterConHotfixes(dir);
  git(dir, "merge", "-q", "--no-ff", "-m", "Merge branch 'master' into develop", "master-local");
  assert.deepEqual(analizarPush({ cwd: dir, args: ["gitlab", "feat-x"] }).errores, []);
});

test("gitlab: un merge que trae master igual rechaza markdown nuevo agregado en el merge", () => {
  const dir = repo(GITLAB, "gitlab", "develop");
  ramaMasterConHotfixes(dir);
  git(dir, "merge", "-q", "--no-ff", "--no-commit", "master-local");
  mkdirSync(join(dir, "docs"), { recursive: true });
  writeFileSync(join(dir, "docs", "otro.md"), "otro");
  git(dir, "add", ".");
  git(dir, "commit", "-q", "-m", "Merge branch 'master' into develop");
  assert.match(analizarPush({ cwd: dir, args: ["gitlab", "feat-x"] }).errores.join(), /docs\/otro\.md/);
});

test("gitlab: un merge de una rama que no esta en master sigue contando todos sus commits", () => {
  const dir = repo(GITLAB, "gitlab", "develop");
  git(dir, "update-ref", "refs/remotes/gitlab/master", "HEAD");
  git(dir, "switch", "-q", "-c", "otra");
  commitear(dir, "o1.txt", "feat: agrega o1");
  git(dir, "switch", "-q", "feat-x");
  git(dir, "merge", "-q", "--no-ff", "-m", "Merge branch 'otra' into develop", "otra");
  assert.match(analizarPush({ cwd: dir, args: ["gitlab", "feat-x"] }).errores.join(), /un solo commit/);
});

test("gitlab: rechaza una rama que no sale de la punta de develop", () => {
  const dir = repo(GITLAB, "gitlab", "develop");
  commitear(dir, "b.txt", "feat: agrega b");
  git(dir, "switch", "-q", "develop");
  commitear(dir, "d.txt", "fix: avance de develop");
  git(dir, "update-ref", "refs/remotes/gitlab/develop", "HEAD");
  git(dir, "switch", "-q", "feat-x");
  assert.match(analizarPush({ cwd: dir, args: ["gitlab", "feat-x"] }).errores.join(), /rebase/);
});

test("gitlab: rechaza archivos de IA en el arbol", () => {
  const dir = repo(GITLAB, "gitlab", "develop");
  commitear(dir, ".claude/settings.json", "feat: agrega config");
  assert.match(analizarPush({ cwd: dir, args: ["gitlab", "feat-x"] }).errores.join(), /\.claude\/settings\.json/);
});

test("gitlab: rechaza la documentacion de conocimiento y los artefactos sdd", () => {
  const dir = repo(GITLAB, "gitlab", "develop");
  commitear(dir, "docs/knowledge/index.md", "docs: agrega indice");
  git(dir, "add", ".");
  writeFileSync(join(dir, "b.txt"), "b");
  mkdirSync(join(dir, "openspec", "changes"), { recursive: true });
  writeFileSync(join(dir, "openspec", "changes", "spec.md"), "s");
  git(dir, "add", ".");
  git(dir, "commit", "-q", "--amend", "-m", "docs: agrega indice");
  const errores = analizarPush({ cwd: dir, args: ["gitlab", "feat-x"] }).errores.join();
  assert.match(errores, /docs\/knowledge\/index\.md/);
  assert.match(errores, /openspec\/changes\/spec\.md/);
});

test("gitlab: no confunde otra documentacion con conocimiento de IA", () => {
  const dir = repo(GITLAB, "gitlab", "develop");
  commitear(dir, "docs/knowledge-base.md", "docs: agrega guia");
  assert.doesNotMatch(analizarPush({ cwd: dir, args: ["gitlab", "feat-x"] }).errores.join(), /archivos de IA/);
});

test("gitlab: rechaza un .md agregado o modificado fuera del README de la raiz", () => {
  const dir = repo(GITLAB, "gitlab", "develop");
  commitear(dir, "docs/flujo-cita.md", "docs: agrega flujo");
  assert.match(analizarPush({ cwd: dir, args: ["gitlab", "feat-x"] }).errores.join(), /\.md que no van a GitLab: docs\/flujo-cita\.md/);
});

test("gitlab: deja pasar el README de la raiz, el de prisma y el borrado de un .md", () => {
  const dir = repo(GITLAB, "gitlab", "develop");
  git(dir, "switch", "-q", "develop");
  commitear(dir, "docs/viejo.md", "docs: agrega viejo");
  git(dir, "update-ref", "refs/remotes/gitlab/develop", "HEAD");
  git(dir, "switch", "-q", "-C", "feat-x");
  writeFileSync(join(dir, "README.md"), "readme");
  mkdirSync(join(dir, "prisma"), { recursive: true });
  writeFileSync(join(dir, "prisma", "README.md"), "instalacion");
  git(dir, "rm", "-q", "docs/viejo.md");
  git(dir, "add", ".");
  git(dir, "commit", "-q", "-m", "docs: actualiza el readme y retira viejo");
  assert.deepEqual(analizarPush({ cwd: dir, args: ["gitlab", "feat-x"] }).errores, []);
});

test("gitlab: deja pasar docs/arquitectura.md, aprobado por supervision", () => {
  const dir = repo(GITLAB, "gitlab", "develop");
  commitear(dir, "docs/arquitectura.md", "docs: agrega arquitectura");
  assert.deepEqual(analizarPush({ cwd: dir, args: ["gitlab", "feat-x"] }).errores, []);
});

test("gitlab: deja pasar una prueba que solo comprueba que una carpeta de docs no exista", () => {
  const dir = repo(GITLAB, "gitlab", "develop");
  commitearContenido(dir, "tests/instalacion.test.ts", 'existsSync(path.join(process.cwd(), "docs", "base-de-datos"))', "test: agrega instalacion");
  assert.deepEqual(analizarPush({ cwd: dir, args: ["gitlab", "feat-x"] }).errores, []);
});

test("gitlab: rechaza una prueba que lee un .md de docs", () => {
  const dir = repo(GITLAB, "gitlab", "develop");
  commitearContenido(dir, "tests/eventos.test.ts", LEE_DOCS, "test: agrega eventos");
  assert.match(analizarPush({ cwd: dir, args: ["gitlab", "feat-x"] }).errores.join(), /pruebas que leen docs\/: tests\/eventos\.test\.ts/);
});

test("gitlab: rechaza --force sin lease y acepta --force-with-lease", () => {
  const dir = repo(GITLAB, "gitlab", "develop");
  commitear(dir, "b.txt", "feat: agrega b");
  assert.match(analizarPush({ cwd: dir, args: ["--force", "gitlab", "feat-x"] }).errores.join(), /force-with-lease/);
  assert.deepEqual(analizarPush({ cwd: dir, args: ["--force-with-lease", "gitlab", "feat-x"] }).errores, []);
});

test("gitlab: rechaza un commit con mensaje fuera de formato", () => {
  const dir = repo(GITLAB, "gitlab", "develop");
  commitear(dir, "b.txt", "add b file");
  assert.match(analizarPush({ cwd: dir, args: ["gitlab", "feat-x"] }).errores.join(), /tipo convencional/);
});

test("github: permite varios commits sobre develop pero no empujar directo a ramas protegidas", () => {
  const dir = repo(GITHUB, "origin", "develop");
  commitear(dir, "b.txt", "feat: agrega b");
  commitear(dir, "c.txt", "fix: agrega c");
  const r = analizarPush({ cwd: dir, args: ["origin", "feat-x"] });
  assert.equal(r.plataforma, "GitHub");
  assert.equal(r.base, "origin/develop");
  assert.deepEqual(r.errores, []);
  for (const rama of ["main", "develop", "release/1.0.0"]) {
    assert.match(analizarPush({ cwd: dir, args: ["origin", `HEAD:${rama}`] }).errores.join(), /protegida/);
  }
});

test("github: no exige ausencia de archivos de IA", () => {
  const dir = repo(GITHUB, "origin", "develop");
  commitear(dir, "CLAUDE.md", "docs: agrega guia");
  commitear(dir, "docs/knowledge/index.md", "docs: agrega indice");
  assert.deepEqual(analizarPush({ cwd: dir, args: ["origin", "feat-x"] }).errores, []);
});

test("github: deja pasar los .md y las pruebas que leen docs", () => {
  const dir = repo(GITHUB, "origin", "develop");
  commitear(dir, "docs/flujo-cita.md", "docs: agrega flujo");
  commitearContenido(dir, "tests/eventos.test.ts", LEE_DOCS, "test: agrega eventos");
  assert.deepEqual(analizarPush({ cwd: dir, args: ["origin", "feat-x"] }).errores, []);
});

const CERO = "0".repeat(40);
const lineaPush = (dir) => `refs/heads/feat-x ${git(dir, "rev-parse", "HEAD")} refs/heads/feat-x ${CERO}`;

test("pre-push: bloquea archivos de IA hacia gitlab aunque el push sea manual", () => {
  const dir = repo(GITLAB, "gitlab", "develop");
  commitear(dir, "docs/knowledge/index.md", "docs: agrega indice");
  assert.match(revisarPrePush({ cwd: dir, url: GITLAB, entrada: lineaPush(dir) }).join(), /docs\/knowledge\/index\.md/);
});

test("pre-push: bloquea un .md hacia gitlab aunque el push sea manual", () => {
  const dir = repo(GITLAB, "gitlab", "develop");
  commitear(dir, "docs/flujo-cita.md", "docs: agrega flujo");
  assert.match(revisarPrePush({ cwd: dir, url: GITLAB, remoto: "gitlab", entrada: lineaPush(dir) }).join(), /docs\/flujo-cita\.md/);
});

test("pre-push: un merge que trae master no revisa los .md que ya estan en master", () => {
  const dir = repo(GITLAB, "gitlab", "develop");
  ramaMasterConHotfixes(dir);
  git(dir, "merge", "-q", "--no-ff", "-m", "Merge branch 'master' into develop", "master-local");
  assert.deepEqual(revisarPrePush({ cwd: dir, url: GITLAB, remoto: "gitlab", entrada: lineaPush(dir) }), []);
});

test("pre-push: deja pasar archivos de IA hacia github", () => {
  const dir = repo(GITHUB, "origin", "main");
  commitear(dir, "docs/knowledge/index.md", "docs: agrega indice");
  assert.deepEqual(revisarPrePush({ cwd: dir, url: GITHUB, entrada: lineaPush(dir) }), []);
});

test("pre-push: deja pasar un arbol limpio hacia gitlab y el borrado de ramas", () => {
  const dir = repo(GITLAB, "gitlab", "develop");
  commitear(dir, "b.txt", "feat: agrega b");
  assert.deepEqual(revisarPrePush({ cwd: dir, url: GITLAB, entrada: lineaPush(dir) }), []);
  assert.deepEqual(revisarPrePush({ cwd: dir, url: GITLAB, entrada: `(delete) ${CERO} refs/heads/vieja ${CERO}` }), []);
});

test("sin argumentos usa la rama actual y su upstream", () => {
  const dir = repo(GITLAB, "gitlab", "develop");
  commitear(dir, "b.txt", "feat: agrega b");
  git(dir, "update-ref", "refs/remotes/gitlab/feat-x", "HEAD");
  git(dir, "branch", "--set-upstream-to=gitlab/feat-x");
  const r = analizarPush({ cwd: dir, args: [] });
  assert.equal(r.remoto, "gitlab");
  assert.equal(r.destino, "feat-x");
});

test("sin conexion al servidor no se cuelga y lo informa como inalcanzable", async () => {
  const dir = repo("ssh://git@127.0.0.1:1/x.git", "gitlab", "develop");
  const inicio = Date.now();
  const c = await actualizarBase({ cwd: dir, remoto: "gitlab", rama: "develop" });
  assert.equal(c.alcanzable, false);
  assert.equal(c.host, "127.0.0.1");
  assert.ok(Date.now() - inicio < 5000);
});

test("con conexion pero fetch fallido lo informa sin colgarse", async () => {
  const servidor = createServer((s) => s.end()).listen(0, "127.0.0.1");
  await new Promise((r) => servidor.once("listening", r));
  const dir = repo(`ssh://git@127.0.0.1:${servidor.address().port}/x.git`, "gitlab", "develop");
  const c = await actualizarBase({ cwd: dir, remoto: "gitlab", rama: "develop" });
  servidor.close();
  assert.equal(c.alcanzable, true);
  assert.equal(c.actualizada, false);
});

const LOCAL_OK = { plataforma: "GitLab", remoto: "gitlab", origen: "x", destino: "x", base: "gitlab/develop", baseSha: "abc1234", errores: [] };

test("sin VPN y sin errores locales pregunta al usuario con un resumen", () => {
  const d = decidirPush(LOCAL_OK, { alcanzable: false, host: "gitlab.example.org" });
  assert.equal(d.tipo, "ask");
  assert.match(d.texto, /VPN/);
  assert.match(d.texto, /abc1234/);
});

test("con fetch fallido tambien pregunta", () => {
  assert.equal(decidirPush(LOCAL_OK, { alcanzable: true, actualizada: false, detalle: "Permission denied" }).tipo, "ask");
});

test("los errores ciertos bloquean aunque no haya conexion", () => {
  assert.equal(decidirPush({ ...LOCAL_OK, errores: ["la rama develop esta protegida"] }, { alcanzable: false }).tipo, "deny");
});

test("con la base actualizada y sin errores deja pasar", () => {
  const d = decidirPush(LOCAL_OK, { alcanzable: true, actualizada: true, antes: "aaa1111", despues: "abc1234" });
  assert.equal(d.tipo, "ok");
  assert.match(d.texto, /aaa1111 -> abc1234/);
});

test("bd: niega migraciones, seeds y scripts que escriben en la base", () => {
  for (const c of [
    "npx prisma migrate deploy",
    "node /opt/prisma/node_modules/prisma/build/index.js migrate reset --force",
    "npx prisma db push",
    "npx prisma db execute --stdin",
    "cd x && npm run db:seed:eess",
    "node scripts/db-seed-dev.mjs --reiniciar",
    "npm run crear-admin",
    "node dist/scripts/crear-admin.js",
  ]) {
    assert.equal(clasificarComandoBd(c)?.decision, "deny", c);
  }
});

test("bd: pregunta antes de ejecutar SQL directo", () => {
  for (const c of ['psql -U app -d qa -c "SELECT 1"', "docker exec pg psql -U x -f carga.sql", "PGPASSWORD=x psql -h host qa < carga.sql"]) {
    assert.equal(clasificarComandoBd(c)?.decision, "ask", c);
  }
});

test("bd: deja pasar lo que no toca la base", () => {
  for (const c of ["npx prisma generate", "npx prisma validate", "npx prisma migrate status", "npx prisma migrate diff --from-empty", "npm run db:test", "psql --version", "git log --grep migrate", 'echo "prisma migrate deploy"']) {
    assert.equal(clasificarComandoBd(c), null, c);
  }
});

test("plataformas: un host registrado en la config cuenta como GitLab aunque no diga gitlab", () => {
  const plataformas = construirPlataformas(CONFIG_INSTITUCIONAL);
  for (const url of [INSTITUCIONAL, "https://git.institucion.example/grupo/proyecto.git", "ssh://git@git.institucion.example:2222/grupo/proyecto.git"]) {
    assert.equal(plataformas.find((p) => p.url.test(url))?.nombre, "GitLab", url);
  }
  assert.equal(plataformas.find((p) => p.url.test("git@otro.institucion.example:grupo/proyecto.git")), undefined);
  assert.equal(plataformas.find((p) => p.url.test(GITHUB))?.nombre, "GitHub");
});

test("plataformas: sin config solo reconoce gitlab en la URL", () => {
  for (const config of [null, undefined, {}, { gitlab: "x" }, { gitlab: [{ institucion: "sin host" }, { host: 3 }, { host: "con espacio y/barra" }] }]) {
    const plataformas = construirPlataformas(config);
    assert.equal(plataformas.find((p) => p.url.test(GITLAB))?.nombre, "GitLab");
    assert.equal(plataformas.find((p) => p.url.test(INSTITUCIONAL)), undefined, JSON.stringify(config));
  }
});

test("plataformas: config ausente o invalida no rompe y no registra hosts", () => {
  const dir = mkdtempSync(join(tmpdir(), "config-"));
  assert.equal(leerConfigPlataformas(join(dir, "no-existe.json")), null);
  writeFileSync(join(dir, "rota.json"), "{ no es json");
  assert.equal(leerConfigPlataformas(join(dir, "rota.json")), null);
  writeFileSync(join(dir, "buena.json"), JSON.stringify(CONFIG_INSTITUCIONAL));
  assert.deepEqual(leerConfigPlataformas(join(dir, "buena.json")), CONFIG_INSTITUCIONAL);
});

test("plataformas: extrae el host de URLs ssh, scp y https", () => {
  assert.equal(hostDeUrl("git@git.institucion.example:grupo/proyecto.git"), "git.institucion.example");
  assert.equal(hostDeUrl("https://git.institucion.example/grupo/proyecto.git"), "git.institucion.example");
  assert.equal(hostDeUrl("https://usuario@git.institucion.example:8443/grupo/proyecto.git"), "git.institucion.example");
  assert.equal(hostDeUrl("ssh://git@git.institucion.example:2222/grupo/proyecto.git"), "git.institucion.example");
  assert.equal(hostDeUrl("C:/repos/local.git"), null);
});

test("gitlab institucional: un host registrado aplica las reglas de GitLab", () => {
  const plataformas = construirPlataformas(CONFIG_INSTITUCIONAL);
  const dir = repo(INSTITUCIONAL, "gitlab", "develop");
  commitear(dir, "b.txt", "feat: agrega b");
  const r = analizarPush({ cwd: dir, args: ["gitlab", "feat-x"] }, plataformas);
  assert.equal(r.plataforma, "GitLab");
  assert.deepEqual(r.errores, []);
  commitear(dir, ".claude/settings.json", "feat: agrega config");
  assert.match(analizarPush({ cwd: dir, args: ["gitlab", "feat-x"] }, plataformas).errores.join(), /un solo commit/);
  assert.match(revisarPrePush({ cwd: dir, url: INSTITUCIONAL, entrada: lineaPush(dir), plataformas }).join(), /\.claude\/settings\.json/);
});

test("remoto desconocido: pregunta y nombra el host para registrarlo", () => {
  const dir = repo(INSTITUCIONAL, "origin", "develop");
  commitear(dir, "b.txt", "feat: agrega b");
  const r = analizarPush({ cwd: dir, args: ["origin", "feat-x"] }, construirPlataformas(null));
  assert.equal(r.plataforma, "desconocida");
  assert.equal(r.host, "git.institucion.example");
  const d = decidirPush(r, null);
  assert.equal(d.tipo, "ask");
  assert.match(d.texto, /Remoto desconocido "git\.institucion\.example"/);
  assert.match(d.texto, /plataformas\.local\.json/);
});

test("remoto desconocido: los errores ciertos igual bloquean", () => {
  const d = decidirPush({ plataforma: "desconocida", host: "x.example", remoto: "origin", origen: "x", destino: "x", base: null, baseSha: null, errores: ["el remoto no existe"] }, null);
  assert.equal(d.tipo, "deny");
});

test("pre-push: un remoto desconocido solo avisa y no bloquea", () => {
  const plataformas = construirPlataformas(null);
  const dir = repo(INSTITUCIONAL, "origin", "develop");
  commitear(dir, ".claude/settings.json", "feat: agrega config");
  assert.deepEqual(revisarPrePush({ cwd: dir, url: INSTITUCIONAL, remoto: "origin", entrada: lineaPush(dir), plataformas }), []);
  assert.match(avisoPlataforma(INSTITUCIONAL, plataformas), /Remoto desconocido "git\.institucion\.example"/);
  assert.equal(avisoPlataforma(GITLAB, plataformas), null);
  assert.equal(avisoPlataforma(GITHUB, plataformas), null);
  assert.equal(avisoPlataforma("C:/repos/local.git", plataformas), null);
});
