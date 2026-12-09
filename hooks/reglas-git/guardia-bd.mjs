import { tokenizar } from "./guardia-push.mjs";

const SOLO_TEXTO = new Set(["echo", "printf", "git", "rg", "grep", "cat", "bat", "sed", "awk", "head", "tail"]);
const PRISMA = /(^|[\\/])prisma([\\/]build[\\/]index\.js)?$/;
const PRISMA_ESCRIBE = { migrate: new Set(["deploy", "dev", "reset", "resolve"]), db: new Set(["push", "execute", "seed"]) };
const SCRIPT_NPM_ESCRIBE = /^(db:seed.*|db:reset|db:migrate.*|crear-admin|crear-usuario-prueba)$/;
const ARCHIVO_ESCRIBE = /db-seed|crear-admin|crear-usuario-prueba|cargar_establecimientos/;
const PSQL = /(^|[\\/])psql(\.exe)?$/;

function sinVariables(tokens) {
  let i = 0;
  while (i < tokens.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(tokens[i])) i++;
  return tokens.slice(i);
}

function negar(comando, que) {
  return {
    decision: "deny",
    motivo: `Guardia de base de datos: ${que} no se ejecuta de forma automatica (${comando}). Si hace falta, pide al usuario que lo ejecute el mismo con "! ${comando}".`,
  };
}

export function clasificarComandoBd(comando) {
  for (const segmento of tokenizar(comando)) {
    const tokens = sinVariables(segmento);
    if (!tokens.length || SOLO_TEXTO.has(tokens[0])) continue;
    const texto = tokens.join(" ");

    const iPrisma = tokens.findIndex((t) => PRISMA.test(t));
    if (iPrisma !== -1) {
      const [orden, accion] = [tokens[iPrisma + 1], tokens[iPrisma + 2]];
      if (PRISMA_ESCRIBE[orden]?.has(accion)) return negar(texto, `prisma ${orden} ${accion} escribe en la base y`);
    }

    const iRun = tokens.findIndex((t, i) => t === "run" && ["npm", "pnpm", "yarn", "bun"].includes(tokens[i - 1]));
    if (iRun !== -1 && SCRIPT_NPM_ESCRIBE.test(tokens[iRun + 1] ?? "")) return negar(texto, `el script ${tokens[iRun + 1]} escribe en la base y`);

    if (tokens[0] === "node" && tokens.slice(1).some((t) => ARCHIVO_ESCRIBE.test(t))) return negar(texto, "un script que escribe en la base");

    if (tokens.some((t) => PSQL.test(t)) && !tokens.some((t) => t === "--version" || t === "-V")) {
      return {
        decision: "ask",
        motivo: `Guardia de base de datos: este comando ejecuta SQL directo con psql (${texto.slice(0, 160)}). Revisa contra que base va antes de aprobarlo.`,
      };
    }
  }
  return null;
}
