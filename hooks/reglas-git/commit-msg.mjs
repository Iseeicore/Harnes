import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const TITULO = /^(feat|fix|chore|docs|refactor|test|perf|build|ci|style|revert)(\([^)]+\))?!?: \S/;
const EXENTOS = /^(Merge |Revert "|fixup! |squash! |amend! )/;
const ATRIBUCION = /co-authored-by:|generated with|noreply@anthropic\.com/i;
const VERBOS_EN_INGLES = new Set([
  "add", "adds", "added", "update", "updates", "updated", "remove", "removes", "removed", "implement", "implements",
  "create", "creates", "use", "make", "improve", "change", "support", "allow", "handle", "bump", "initial",
  "refactor", "rename", "move", "delete", "set", "enable", "disable", "introduce", "replace", "migrate", "clean", "cleanup",
]);
const MAX_TITULO = 100;
const PREFIJO_CARPETA = /^\s*(?:[-*] )?[\w.-]+(?:\/[\w.-]+)+:\s/;

export function validarMensaje(texto) {
  const lineas = texto.replace(/\r/g, "").split("\n").filter((l) => !l.startsWith("#"));
  while (lineas.length && lineas.at(-1).trim() === "") lineas.pop();
  const titulo = lineas[0] ?? "";
  if (EXENTOS.test(titulo)) return [];

  const errores = [];
  if (!TITULO.test(titulo)) {
    errores.push('el titulo debe usar un tipo convencional: "feat: ...", "fix: ...", "chore: ...", "docs: ...", "refactor: ...", "test: ..."');
  } else {
    const primera = titulo.slice(titulo.indexOf(": ") + 2).split(/\s+/)[0].toLowerCase();
    if (VERBOS_EN_INGLES.has(primera)) errores.push(`el titulo debe estar en espanol ("${primera}" es ingles)`);
  }
  if (titulo.length > MAX_TITULO) errores.push(`el titulo tiene ${titulo.length} caracteres; el maximo es ${MAX_TITULO}`);
  if (lineas.some((l) => ATRIBUCION.test(l))) errores.push("el mensaje no puede llevar atribucion de IA (Co-Authored-By, Generated with)");

  if (lineas.length > 1) {
    if (lineas[1].trim() !== "") errores.push("falta una linea en blanco entre el titulo y el cuerpo");
    const cuerpo = lineas.slice(lineas[1].trim() === "" ? 2 : 1).filter((l) => !ATRIBUCION.test(l));
    if (cuerpo.some((l) => l.trim() === "")) errores.push("no dejes lineas en blanco dentro del cuerpo");
    if (cuerpo.some((l) => /^\s*[-*] /.test(l))) errores.push("cada linea del cuerpo va sin guion: empieza directo con lo que cambio");
    if (cuerpo.some((l) => PREFIJO_CARPETA.test(l))) errores.push('las lineas del cuerpo van sin prefijo de carpeta (nada de "lib/fsm: ...")');
  }
  return errores;
}

if (process.argv[1] && resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase()) {
  const errores = validarMensaje(readFileSync(process.argv[2], "utf8"));
  if (errores.length) {
    console.error(`Commit rechazado por el formato:\n${errores.map((e) => `  - ${e}`).join("\n")}\n\nEjemplo:\n  feat: titulo corto en espanol\n\n  que cambio y por que.\n  otro cambio y por que.`);
    process.exit(1);
  }
}
