import { randomInt } from "node:crypto";

export function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// A single cycle guarantees one recipient per participant, no self-assignment,
// and exactly one giver per recipient.
export function createAssignments(names) {
  if (!Array.isArray(names) || names.length !== 6 ||
      names.some(n => typeof n !== "string" || !n.trim()) ||
      new Set(names.map(n => n.trim().toLocaleLowerCase())).size !== 6) {
    throw new Error("Se necesitan seis nombres diferentes.");
  }
  const order = shuffle(names);
  const assignments = Object.create(null);
  order.forEach((name, index) => {
    assignments[name] = order[(index + 1) % order.length];
  });
  return assignments;
}
