import { readFileSync } from "node:fs";
import { clasificarComandoBd } from "./guardia-bd.mjs";
import { actualizarBase, analizarPush, decidirPush, extraerPush } from "./guardia-push.mjs";

function decision(tipo, motivo) {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: tipo, permissionDecisionReason: motivo } }));
}

async function principal() {
  let entrada;
  try {
    entrada = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return;
  }
  if (entrada.tool_name !== "Bash") return;
  const comando = entrada.tool_input?.command ?? "";

  const bd = clasificarComandoBd(comando);
  if (bd) return decision(bd.decision, bd.motivo);

  const push = extraerPush(comando, entrada.cwd ?? process.cwd());
  if (!push) return;
  try {
    let r = analizarPush(push);
    let conexion = null;
    if (r.plataforma !== "desconocida" && r.base) {
      conexion = await actualizarBase({ cwd: push.cwd, remoto: r.remoto, rama: r.base.slice(r.remoto.length + 1) });
      if (conexion.actualizada) r = analizarPush(push);
    }
    const d = decidirPush(r, conexion);
    if (d.tipo === "deny") {
      process.stderr.write(`${d.texto}\n`);
      process.exitCode = 2;
    } else if (d.tipo === "ask") {
      decision("ask", d.texto);
    } else {
      process.stdout.write(JSON.stringify({ systemMessage: d.texto }));
    }
  } catch (error) {
    decision("ask", `Guardia de push: no pudo analizar el push (${error.message}). Revisalo antes de aprobar.`);
  }
}

await principal();
