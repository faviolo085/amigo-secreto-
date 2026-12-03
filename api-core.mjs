import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { createAssignments } from "./draw-core.mjs";

const MAX_FAILS = 5;
const clean = s => String(s ?? "").trim();
const key = code => `room-${code}`;
const res = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

const hashPin = (pin, salt) => scryptSync(pin, salt, 32).toString("hex");
const samePin = (pin, salt, expectedHex) => {
  const a = Buffer.from(hashPin(pin, salt), "hex");
  const b = Buffer.from(expectedHex, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
};
const randomCode = () => randomBytes(4).toString("hex").slice(0, 6).toUpperCase();

export function createHandler(store) {
  const load = code => store.get(key(code), { type: "json" });
  const save = (code, room) => store.setJSON(key(code), room);

  return async function handler(req) {
    if (req.method !== "POST") return res(405, { error: "Método no permitido." });
    try {
      const body = await req.json();
      const action = body.action;

      if (action === "create") {
        const names = (body.names || []).map(clean);
        if (names.length !== 6 || names.some(n => !n) ||
            new Set(names.map(n => n.toLocaleLowerCase())).size !== 6)
          return res(400, { error: "Se necesitan seis nombres diferentes." });
        let code;
        do { code = randomCode(); } while (await load(code));
        const room = { names, participants: {}, assignments: null,
          salt: randomBytes(16).toString("hex"), createdAt: Date.now() };
        await save(code, room);
        return res(200, { code });
      }

      const code = clean(body.code).toUpperCase();
      if (!/^[A-F0-9]{6}$/.test(code)) return res(400, { error: "Código inválido." });
      let room = await load(code);
      if (!room) return res(404, { error: "No encontramos ese sorteo. Revisa el código." });

      if (action === "status")
        return res(200, { names: room.names, count: Object.keys(room.participants).length, ready: Boolean(room.assignments) });

      if (action === "join") {
        const name = clean(body.name), pin = clean(body.pin);
        if (!room.names.includes(name)) return res(400, { error: "Selecciona uno de los nombres del sorteo." });
        if (pin.length < 4 || pin.length > 12) return res(400, { error: "Tu PIN debe tener entre 4 y 12 caracteres." });
        if (room.assignments) return res(409, { error: "El sorteo ya comenzó. Ya no se aceptan registros." });
        if (room.participants[name]) return res(409, { error: "Este nombre ya está registrado. Usa Entrar con tu PIN." });
        const entry = { pinHash: hashPin(pin, room.salt), fails: 0, joinedAt: Date.now() };
        // Si dos personas se registran a la vez, una escritura puede pisar a la otra:
        // guardamos y verificamos que nuestro registro quedó; si no, reintentamos.
        for (let attempt = 0; attempt < 5; attempt++) {
          room.participants[name] = entry;
          if (Object.keys(room.participants).length === 6 && !room.assignments)
            room.assignments = createAssignments(room.names);
          await save(code, room);
          const check = await load(code);
          if (check?.participants?.[name]?.pinHash === entry.pinHash) { room = check; break; }
          room = check;
          if (room.participants[name]) break;
        }
        return res(200, { ready: Boolean(room.assignments) });
      }

      if (action === "reveal") {
        const name = clean(body.name), pin = clean(body.pin);
        if (!room.assignments) return res(409, { error: "Todavía faltan participantes por registrarse." });
        const p = room.participants[name];
        if (!p) return res(401, { error: "Nombre o PIN incorrectos." });
        if ((p.fails || 0) >= MAX_FAILS)
          return res(429, { error: "Demasiados intentos fallidos. Habla con el organizador para crear un sorteo nuevo." });
        if (!samePin(pin, room.salt, p.pinHash)) {
          p.fails = (p.fails || 0) + 1;
          await save(code, room);
          return res(401, { error: "Nombre o PIN incorrectos." });
        }
        if (p.fails) { p.fails = 0; await save(code, room); }
        return res(200, { recipient: room.assignments[name] });
      }

      return res(400, { error: "Acción desconocida." });
    } catch (e) {
      console.error(e);
      return res(500, { error: "No se pudo procesar la solicitud. Inténtalo de nuevo." });
    }
  };
}
