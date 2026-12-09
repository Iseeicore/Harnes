import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { ARCHIVOS_DE_IA, PLATAFORMAS, hostDeUrl, masterDelBackMerge, mensajeRemotoDesconocido, revisarSinMarkdown } from "./guardia-push.mjs";

const SHA_VACIO = /^0+$/;

function git(cwd, ...args) {
  try {
    return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}

// Unknown remotes only get a warning: the real git hook never blocks on them.
export function avisoPlataforma(url, plataformas = PLATAFORMAS) {
  const host = hostDeUrl(url);
  if (!host || plataformas.some((p) => p.url.test(url))) return null;
  return mensajeRemotoDesconocido(host);
}

export function revisarPrePush({ cwd, url, remoto = "gitlab", entrada, plataformas = PLATAFORMAS }) {
  const plataforma = plataformas.find((p) => p.url.test(url ?? ""));
  if (!plataforma?.sinArchivosDeIa) return [];
  const base = `refs/remotes/${remoto}/${plataforma.ramaBase}`;
  const hayBase = git(cwd, "rev-parse", "--verify", "--quiet", base) !== null;
  const errores = [];
  for (const linea of entrada.split("\n").filter(Boolean)) {
    const [, shaLocal, refRemota] = linea.trim().split(/\s+/);
    if (!shaLocal || SHA_VACIO.test(shaLocal)) continue;
    const deIa = (git(cwd, "ls-tree", "-r", "--name-only", shaLocal) ?? "").split("\n").filter((f) => ARCHIVOS_DE_IA.test(f));
    if (deIa.length) errores.push(`${refRemota}: el arbol lleva archivos de IA que no van a ${plataforma.nombre}: ${deIa.slice(0, 5).join(", ")}`);
    if (plataforma.sinMarkdown && hayBase) {
      const master = masterDelBackMerge(cwd, remoto, shaLocal);
      for (const e of revisarSinMarkdown(cwd, base, shaLocal, plataforma.nombre, master)) errores.push(`${refRemota}: ${e}`);
    }
  }
  return errores;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [remoto, url] = process.argv.slice(2);
  const aviso = avisoPlataforma(url ?? "");
  if (aviso) process.stderr.write(`Guardia pre-push | remoto ${remoto}\n${aviso}\n`);
  const errores = revisarPrePush({ cwd: process.cwd(), url, remoto, entrada: readFileSync(0, "utf8") });
  if (errores.length) {
    process.stderr.write(`Guardia pre-push | remoto ${remoto}\nPush bloqueado:\n${errores.map((e) => `  - ${e}`).join("\n")}\nSaca esos archivos o cambios del commit antes de subir a GitLab.\n`);
    process.exitCode = 1;
  }
}
