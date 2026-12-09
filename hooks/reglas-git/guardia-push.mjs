import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { connect } from "node:net";
import { fileURLToPath } from "node:url";
import { validarMensaje } from "./commit-msg.mjs";

// Institutional hosts live only in this local file, never in the repository.
export const RUTA_CONFIG_PLATAFORMAS = fileURLToPath(new URL("./plataformas.local.json", import.meta.url));
const HOST_VALIDO = /^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/i;

export function leerConfigPlataformas(ruta = RUTA_CONFIG_PLATAFORMAS) {
  try {
    return JSON.parse(readFileSync(ruta, "utf8"));
  } catch {
    return null;
  }
}

function hostsGitlab(config) {
  const lista = Array.isArray(config?.gitlab) ? config.gitlab : [];
  return lista.map((entrada) => entrada?.host).filter((host) => typeof host === "string" && HOST_VALIDO.test(host));
}

function patronGitlab(config) {
  const hosts = hostsGitlab(config).map((host) => host.replace(/[.-]/g, (c) => `\\${c}`));
  if (!hosts.length) return /gitlab/i;
  return new RegExp(`gitlab|(^|[@/])(${hosts.join("|")})([:/]|$)`, "i");
}

export function construirPlataformas(config) {
  return [
    {
      nombre: "GitLab",
      url: patronGitlab(config),
      protegidas: /^(develop|main|master|release\/.+)$/,
      ramaBase: "develop",
      unSoloCommit: true,
      sinArchivosDeIa: true,
      sinMarkdown: true,
      pedido: "merge request",
    },
    {
      nombre: "GitHub",
      url: /github\.com/i,
      protegidas: /^(develop|main|master|release\/.+)$/,
      ramaBase: "develop",
      unSoloCommit: false,
      sinArchivosDeIa: false,
      sinMarkdown: false,
      pedido: "pull request",
    },
  ];
}

export const PLATAFORMAS = construirPlataformas(leerConfigPlataformas());
export const ARCHIVOS_DE_IA =/(^|\/)(CLAUDE\.md|AGENTS\.md|\.mcp\.json)$|(^|\/)\.(claude|cursor|windsurf|codegraph|atl)\/|(^|\/)(docs\/knowledge|openspec)\//;
export const MARKDOWN_PERMITIDO = /^((prisma\/)?README\.md|docs\/arquitectura\.md)$/;
const PRUEBA = /^tests\/.+\.(ts|tsx|js|mjs)$/;
const LEE_DOCS = /["'`]docs["'`][^;\n]*\.md\b|["'`/]docs\/[^"'`\s]*\.md\b/;
const FLAGS_CON_VALOR = new Set(["-o", "--push-option", "--repo", "--receive-pack", "--exec"]);

export function tokenizar(comando) {
  const segmentos = [[]];
  let actual = "";
  let comilla = null;
  let hayToken = false;
  const cerrar = () => {
    if (hayToken) segmentos.at(-1).push(actual);
    actual = "";
    hayToken = false;
  };
  for (let i = 0; i < comando.length; i++) {
    const c = comando[i];
    if (comilla) {
      if (c === comilla) comilla = null;
      else actual += c;
      continue;
    }
    if (c === '"' || c === "'") {
      comilla = c;
      hayToken = true;
    } else if (c === "&" && comando[i + 1] === "&") {
      cerrar();
      segmentos.push([]);
      i++;
    } else if (c === "|" || c === ";" || c === "\n") {
      cerrar();
      segmentos.push([]);
      if (c === "|" && comando[i + 1] === "|") i++;
    } else if (/\s/.test(c)) {
      cerrar();
    } else {
      actual += c;
      hayToken = true;
    }
  }
  cerrar();
  return segmentos.filter((s) => s.length);
}

function rutaNormal(ruta) {
  return ruta.replace(/^\/([a-zA-Z])\//, (_, letra) => `${letra.toUpperCase()}:/`);
}

export function extraerPush(comando, cwdInicial) {
  let cwd = cwdInicial;
  for (const tokens of tokenizar(comando)) {
    if (tokens[0] === "cd" && tokens[1]) {
      cwd = rutaNormal(tokens[1]);
      continue;
    }
    if (tokens[0] !== "git") continue;
    let i = 1;
    let cwdGit = cwd;
    while (i < tokens.length && tokens[i].startsWith("-")) {
      if (tokens[i] === "-C") cwdGit = rutaNormal(tokens[++i] ?? cwdGit);
      else if (tokens[i] === "-c") i++;
      i++;
    }
    if (tokens[i] !== "push") continue;
    const args = tokens.slice(i + 1).filter((t) => !/^\d*>/.test(t));
    return { cwd: cwdGit, args };
  }
  return null;
}

function git(cwd, ...args) {
  try {
    return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}

function leerArgs(args) {
  const posicionales = [];
  let force = false;
  let lease = false;
  let borrar = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (FLAGS_CON_VALOR.has(a)) i++;
    else if (a.startsWith("--force-with-lease") || a === "--force-if-includes") lease = true;
    else if (a === "--force") force = true;
    else if (a === "--delete") borrar = true;
    else if (/^-[a-zA-Z]+$/.test(a)) {
      if (a.includes("f")) force = true;
      if (a.includes("d")) borrar = true;
    } else if (!a.startsWith("-")) posicionales.push(a);
  }
  return { posicionales, force, lease, borrar };
}

// A back-merge brings commits that already live in the remote master into the base branch.
// Returns the remote master sha when the pushed commit is a merge with a parent inside it.
export function masterDelBackMerge(cwd, remoto, commit) {
  const master = git(cwd, "rev-parse", "--verify", "--quiet", `refs/remotes/${remoto}/master`);
  if (!master) return null;
  const [, , ...padresMergeados] = (git(cwd, "rev-list", "--parents", "-n", "1", commit) ?? "").split(" ");
  const traeMaster = padresMergeados.some((padre) => git(cwd, "merge-base", "--is-ancestor", padre, master) !== null);
  return traeMaster ? master : null;
}

function cambiadosEnMaster(cwd, base, master) {
  const desde = master && git(cwd, "merge-base", base, master);
  if (!desde) return new Set();
  return new Set((git(cwd, "diff", "--no-renames", "--name-only", desde, master) ?? "").split("\n").filter(Boolean));
}

export function revisarSinMarkdown(cwd, base, commit, plataforma, master = null) {
  const yaEnMaster = cambiadosEnMaster(cwd, base, master);
  const cambiados = (git(cwd, "diff", "--no-renames", "--name-status", base, commit) ?? "")
    .split("\n")
    .map((linea) => linea.split("\t"))
    .filter(([estado, ruta]) => ruta && /^[AM]/.test(estado) && !yaEnMaster.has(ruta))
    .map(([, ruta]) => ruta);
  const errores = [];
  const markdown = cambiados.filter((ruta) => ruta.endsWith(".md") && !MARKDOWN_PERMITIDO.test(ruta));
  if (markdown.length) errores.push(`lleva archivos .md que no van a ${plataforma}: ${markdown.slice(0, 5).join(", ")}`);
  const leenDocs = cambiados.filter((ruta) => PRUEBA.test(ruta) && LEE_DOCS.test(git(cwd, "show", `${commit}:${ruta}`) ?? ""));
  if (leenDocs.length) errores.push(`lleva pruebas que leen docs/: ${leenDocs.slice(0, 5).join(", ")}; en ${plataforma} las pruebas no dependen de .md`);
  return errores;
}

export function analizarPush({ cwd, args }, plataformas = PLATAFORMAS) {
  const { posicionales, force, lease, borrar } = leerArgs(args);
  const actual = git(cwd, "symbolic-ref", "--short", "HEAD");
  const upstream = git(cwd, "rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}");
  const [remotoUpstream, ...resto] = upstream ? upstream.split("/") : [];
  const remoto = posicionales[0] ?? remotoUpstream ?? "origin";

  let refspec = posicionales[1];
  let forzadoPorRefspec = false;
  if (refspec?.startsWith("+")) {
    forzadoPorRefspec = true;
    refspec = refspec.slice(1);
  }
  let [origen, destino] = refspec ? refspec.split(":") : [actual, remoto === remotoUpstream && resto.length ? resto.join("/") : actual];
  if (!origen || origen === "HEAD") origen = actual ?? "HEAD";
  destino = (destino || origen).replace(/^refs\/heads\//, "");

  const url = git(cwd, "remote", "get-url", remoto) ?? "";
  const plataforma = plataformas.find((p) => p.url.test(url));
  const resultado = { plataforma: plataforma?.nombre ?? "desconocida", host: hostDeUrl(url), remoto, origen, destino, base: null, baseSha: null, errores: [] };
  if (!url) {
    resultado.errores.push(`el remoto "${remoto}" no existe en este repositorio`);
    return resultado;
  }
  if (!plataforma) return resultado;

  const errores = resultado.errores;
  if (plataforma.protegidas.test(destino)) {
    errores.push(`la rama "${destino}" esta protegida en ${plataforma.nombre}: sube a una rama propia y fusiona con un ${plataforma.pedido}`);
  }
  if ((force || forzadoPorRefspec) && !lease) errores.push("usa --force-with-lease en lugar de --force: solo reemplaza la rama si nadie la cambio");
  if (borrar) return resultado;

  const commit = git(cwd, "rev-parse", "--verify", "--quiet", `${origen}^{commit}`);
  if (!commit) {
    errores.push(`no existe la rama o commit local "${origen}"`);
    return resultado;
  }

  resultado.base = `${remoto}/${plataforma.ramaBase}`;
  resultado.baseSha = git(cwd, "rev-parse", "--short", "--verify", "--quiet", `refs/remotes/${resultado.base}`);
  if (!resultado.baseSha) {
    if (plataforma.unSoloCommit) errores.push(`falta la referencia ${resultado.base}: corre "git fetch ${remoto} ${plataforma.ramaBase}" antes de subir`);
    return resultado;
  }

  const master = masterDelBackMerge(cwd, remoto, commit);
  const rango = master ? [`${resultado.base}..${commit}`, `^${master}`] : [`${resultado.base}..${commit}`];

  if (plataforma.unSoloCommit) {
    if (git(cwd, "merge-base", "--is-ancestor", resultado.base, commit) === null) {
      errores.push(`la rama no sale de la punta actual de ${resultado.base} (${resultado.baseSha}): haz rebase sobre ella`);
    }
    const cantidad = Number(git(cwd, "rev-list", "--count", ...rango));
    if (cantidad !== 1) errores.push(`en ${plataforma.nombre} cada rama lleva un solo commit sobre ${resultado.base} y esta tiene ${cantidad}: une los cambios con --amend`);
  }

  if (plataforma.sinArchivosDeIa) {
    const deIa = (git(cwd, "ls-tree", "-r", "--name-only", commit) ?? "").split("\n").filter((f) => ARCHIVOS_DE_IA.test(f));
    if (deIa.length) errores.push(`el arbol lleva archivos de IA que no van a ${plataforma.nombre}: ${deIa.slice(0, 5).join(", ")}`);
  }

  if (plataforma.sinMarkdown) errores.push(...revisarSinMarkdown(cwd, resultado.base, commit, plataforma.nombre, master));

  const commits = (git(cwd, "rev-list", ...rango) ?? "").split("\n").filter(Boolean);
  for (const sha of commits.slice(0, 20)) {
    for (const e of validarMensaje(git(cwd, "log", "-1", "--format=%B", sha) ?? "")) errores.push(`commit ${sha.slice(0, 7)}: ${e}`);
  }
  return resultado;
}


const ESPERA_CONEXION_MS = 3000;
const ESPERA_FETCH_MS = 25000;

function destinoDeRed(url) {
  const ssh = url.match(/^ssh:\/\/(?:[^@/]+@)?([^:/]+)(?::(\d+))?/);
  if (ssh) return { host: ssh[1], puerto: Number(ssh[2] ?? 22) };
  const http = url.match(/^(https?):\/\/(?:[^@/]+@)?([^:/]+)(?::(\d+))?/);
  if (http) return { host: http[2], puerto: Number(http[3] ?? (http[1] === "https" ? 443 : 80)) };
  const scp = url.match(/^(?:[^@/]+@)?([^:/]{2,}):/);
  if (scp) return { host: scp[1], puerto: 22 };
  return null;
}

export function hostDeUrl(url) {
  return destinoDeRed(url ?? "")?.host ?? null;
}

export function mensajeRemotoDesconocido(host) {
  return `Remoto desconocido "${host}": si es la plataforma institucional (GitLab), registrala en plataformas.local.json (host, institucion, registrado) y vuelve a intentar.`;
}

function hayConexion(host, puerto) {
  return new Promise((listo) => {
    const socket = connect({ host, port: puerto });
    const terminar = (valor) => {
      socket.destroy();
      listo(valor);
    };
    socket.setTimeout(ESPERA_CONEXION_MS, () => terminar(false));
    socket.once("connect", () => terminar(true));
    socket.once("error", () => terminar(false));
  });
}

export async function actualizarBase({ cwd, remoto, rama }) {
  const url = git(cwd, "remote", "get-url", remoto) ?? "";
  const red = destinoDeRed(url);
  if (!red) return { local: true, alcanzable: true, actualizada: true };
  if (!(await hayConexion(red.host, red.puerto))) return { host: red.host, alcanzable: false, actualizada: false };
  const antes = git(cwd, "rev-parse", "--short", "--verify", "--quiet", `refs/remotes/${remoto}/${rama}`);
  const fetch = spawnSync("git", ["fetch", "--quiet", remoto, rama], {
    cwd,
    encoding: "utf8",
    timeout: ESPERA_FETCH_MS,
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GIT_SSH_COMMAND: "ssh -o ConnectTimeout=5 -o BatchMode=yes" },
  });
  const despues = git(cwd, "rev-parse", "--short", "--verify", "--quiet", `refs/remotes/${remoto}/${rama}`);
  const detalle = (fetch.stderr ?? "").trim().split("\n").filter((l) => !/post-quantum|store now|upgraded|pq\.html/.test(l)).pop() ?? "";
  return { host: red.host, alcanzable: true, actualizada: fetch.status === 0, antes, despues, detalle: fetch.error ? "el fetch supero el tiempo de espera" : detalle };
}

export function encabezado(r) {
  const base = r.base ? ` | base ${r.base}${r.baseSha ? ` (${r.baseSha})` : ""}` : "";
  return `Guardia de push | ${r.plataforma} | remoto ${r.remoto} | ${r.origen} -> ${r.destino}${base}`;
}

export function decidirPush(r, conexion) {
  const cabecera = encabezado(r);
  const sinActualizar = conexion && !conexion.actualizada;
  if (r.errores.length) {
    const aviso = sinActualizar ? `\n(Analizado con la base local sin actualizar: algun error puede deberse a eso.)` : "";
    return { tipo: "deny", texto: `${cabecera}\nPush bloqueado:\n${r.errores.map((e) => `  - ${e}`).join("\n")}${aviso}\nCorrige lo anterior y vuelve a intentar el push.` };
  }
  if (r.plataforma === "desconocida" && r.host) return { tipo: "ask", texto: `${cabecera}\n${mensajeRemotoDesconocido(r.host)}` };
  if (!conexion || conexion.local) return { tipo: "ok", texto: `${cabecera} | OK` };
  const resumen = `Con la base local (${r.baseSha ?? "sin referencia"}) el analisis no encontro problemas, pero si ${r.base} avanzo la rama podria necesitar rebase.`;
  if (!conexion.alcanzable) {
    return { tipo: "ask", texto: `${cabecera}\nNo hay conexion con ${conexion.host}: ¿VPN activa? No se pudo actualizar ${r.base}.\n${resumen}\n¿Subir igual? (el push tambien fallara si no hay conexion)` };
  }
  if (!conexion.actualizada) {
    return { tipo: "ask", texto: `${cabecera}\nHay conexion con ${conexion.host} pero el fetch de ${r.base} fallo: ${conexion.detalle || "sin detalle"}.\n${resumen}\n¿Subir igual?` };
  }
  const cambio = conexion.antes === conexion.despues ? `base al dia (${conexion.despues})` : `base actualizada ${conexion.antes ?? "sin referencia"} -> ${conexion.despues}`;
  return { tipo: "ok", texto: `${cabecera} | ${cambio} | OK` };
}
