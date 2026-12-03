import test from "node:test";
import assert from "node:assert/strict";
import { createAssignments } from "../draw-core.mjs";

const names = ["Prueba 1", "Prueba 2", "Prueba 3", "Prueba 4", "Prueba 5", "Prueba 6"];

test("genera seis destinatarios, sin autoasignaciones y con recepción única", () => {
  for (let run = 0; run < 5000; run++) {
    const result = createAssignments(names);
    assert.equal(Object.keys(result).length, 6);
    for (const name of names) assert.ok(names.includes(result[name]));
    for (const name of names) assert.notEqual(result[name], name);
    assert.deepEqual([...Object.values(result)].sort(), [...names].sort());
  }
});

test("rechaza listas incompletas o nombres repetidos", () => {
  assert.throws(() => createAssignments(names.slice(0, 5)));
  assert.throws(() => createAssignments(["A", "B", "C", "D", "E", "a"]));
  assert.throws(() => createAssignments(["A", "B", "C", "D", "E", " "]));
});
