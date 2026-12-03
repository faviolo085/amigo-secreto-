import test from "node:test";
import assert from "node:assert/strict";
import { createHandler } from "../api-core.mjs";

function memoryStore() {
  const m = new Map();
  return {
    async get(k) { return m.has(k) ? JSON.parse(m.get(k)) : null; },
    async setJSON(k, v) { m.set(k, JSON.stringify(v)); },
  };
}
const names = ["Prueba 1","Prueba 2","Prueba 3","Prueba 4","Prueba 5","Prueba 6"];
const call = async (h, body) => {
  const r = await h(new Request("http://x/api", { method: "POST", body: JSON.stringify(body) }));
  return { status: r.status, data: await r.json() };
};

test("flujo completo: seis participantes, privacidad y PIN incorrecto", async () => {
  const h = createHandler(memoryStore());
  const { data: { code } } = await call(h, { action: "create", names });
  assert.match(code, /^[A-F0-9]{6}$/);

  for (const [i, n] of names.entries()) {
    const r = await call(h, { action: "join", code, name: n, pin: `pin${i}${i}${i}` });
    assert.equal(r.status, 200);
    assert.equal(r.data.ready, i === 5);
  }
  assert.equal((await call(h, { action: "reveal", code, name: "Prueba 1", pin: "mal-pin" })).status, 401);
  assert.equal((await call(h, { action: "reveal", code, name: "Prueba 1", pin: "pin222" })).status, 401); // PIN de otro

  const got = [];
  for (const [i, n] of names.entries()) {
    const r = await call(h, { action: "reveal", code, name: n, pin: `pin${i}${i}${i}` });
    assert.equal(r.status, 200);
    assert.notEqual(r.data.recipient, n);
    assert.deepEqual(Object.keys(r.data), ["recipient"]);
    got.push(r.data.recipient);
  }
  assert.deepEqual([...got].sort(), [...names].sort());
});

test("bloqueo tras 5 intentos fallidos y sin consulta global", async () => {
  const h = createHandler(memoryStore());
  const { data: { code } } = await call(h, { action: "create", names });
  for (const [i, n] of names.entries()) await call(h, { action: "join", code, name: n, pin: `pin${i}${i}${i}` });
  for (let i = 0; i < 5; i++) await call(h, { action: "reveal", code, name: "Prueba 3", pin: "0000" });
  assert.equal((await call(h, { action: "reveal", code, name: "Prueba 3", pin: "pin222" })).status, 429);
  assert.equal((await call(h, { action: "assignments", code })).status, 400);
  const s = await call(h, { action: "status", code });
  assert.equal(JSON.stringify(s.data).includes("recipient"), false);
});

test("el sexto registro no se puede repetir ni registrar dos veces el mismo nombre", async () => {
  const h = createHandler(memoryStore());
  const { data: { code } } = await call(h, { action: "create", names });
  assert.equal((await call(h, { action: "join", code, name: "Prueba 1", pin: "abcd" })).status, 200);
  assert.equal((await call(h, { action: "join", code, name: "Prueba 1", pin: "efgh" })).status, 409);
});
