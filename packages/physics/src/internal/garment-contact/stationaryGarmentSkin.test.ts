import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsGarmentContact as Contact } from "../../garment/AutoMoviePhysicsGarmentContact";

test("retain the original skin face order through distant, moving and static cloth trials", () => {
  const xyz: number[] = [];
  const indices: number[] = [];
  function face(x: number, z: number): number[] {
    return [x - 1, -1, z, x + 1, -1, z, x, 1, z];
  }
  for (let i: number = 0; i < 99; ++i) {
    // A far-away final partial block can become relevant on a later query.
    xyz.push(...face(i === 32 || i === 65 ? 0 : i === 98 ? 20 : -30, 0));
    indices.push(3 * i, 3 * i + 1, 3 * i + 2);
  }
  const skin: number[] = xyz.slice();
  const wearer = { start: skin, end: skin, indices: indices.slice(), deviation: 0 };
  const prepared = Contact.prepareStationary(xyz, indices, 3);
  assert.ok(prepared.success);
  const { check } = prepared.value;
  xyz.fill(NaN);
  indices.fill(0);
  function compare(x: number, from: number, to: number, deviation: number = 0): Contact.Result {
    const start: number[] = face(x, from);
    const end: number[] = from === to ? start : face(x, to);
    const trial = {
      cloth: { start, end, indices: [0, 1, 2], deviation }, collectSupport: true,
      clearance: 0.001, selfClearance: 0.001, activation: 0.005, timeTolerance: 1e-6, budget: 128,
    };
    const actual: Contact.Result = check(trial);
    assert.deepStrictEqual(actual, Contact.check({ ...trial, wearer }));
    return actual;
  }
  const contacts = compare(0, 0.004, 0.004);
  assert.ok(contacts.success);
  assert.deepEqual([...new Set(contacts.value.support!.map((pair) => pair.wearer.face))], [32, 65]);
  const crossing = compare(20, 1, -1);
  assert.ok(!crossing.success && crossing.value?.first?.otherFace === 98);
  const uncertain = compare(0, 0.012, 0.012, 0.013);
  assert.ok(!uncertain.success && uncertain.value?.first?.kind === "unresolved");
  assert.ok(compare(1e6, 1, 1).success);
  assert.deepStrictEqual(compare(0, 0.004, 0.004), contacts);
});

test("validate the complete stationary skin before narrowing or packing its indices", () => {
  const xyz: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 200, 0, 0];
  for (const bad of [-1, 1.5, 4, 2 ** 32 + 2, NaN]) {
    const result = Contact.prepareStationary(xyz, [0, 1, 2, 0, 1, bad], 3);
    assert.ok(!result.success && result.errors[0]!.path === "wearer.indices[3]");
  }
  const invalid = Contact.prepareStationary([...xyz, NaN, 1, 0], [0, 1, 2], 3);
  assert.ok(!invalid.success && invalid.errors.some((error) => error.path === "wearer.start[12]"));
});

test("isolate nested queries and changes to the cloth particle layout", () => {
  const positions: number[] = [-1, -1, 0, 1, -1, 0, 0, 1, 0, 4, -1, 0, 6, -1, 0, 5, 1, 0];
  const indices: number[] = [0, 1, 2, 3, 4, 5];
  const prepared = Contact.prepareStationary(positions, indices, 3);
  assert.ok(prepared.success);
  const { check } = prepared.value;
  const wearer = { start: positions, end: positions, indices, deviation: 0 };
  function input(start: number[], end: number[]) {
    return {
      cloth: { start, end, indices: [0, 1, 2], deviation: 0 }, collectSupport: true,
      clearance: 0.001, selfClearance: 0.001, activation: 0.005, timeTolerance: 1e-6, budget: 128,
    };
  }
  const top: number[] = [-1, -1, 1, 1, -1, 1, 0, 1, 1];
  const under: number[] = [-1, -1, -1, 1, -1, -1, 0, 1, -1];
  const crossing = input(top, under);
  const nested = input(under, under);
  const expected: Contact.Result = Contact.check({ ...crossing, wearer });
  const hooked: number[] = top.slice();
  Object.defineProperty(hooked, 7, { get: () => {
    assert.ok(check(nested).success);
    return top[7];
  } });
  assert.deepStrictEqual(check(input(hooked, under)), expected);
  for (const trial of [
    input([...top, 0, 0, 1], [...under, 0, 0, -1]),
    input(top, under.slice(1)),
    input(top, [...under.slice(0, 8), Infinity]),
  ]) assert.deepStrictEqual(check(trial), Contact.check({ ...trial, wearer }));
  assert.deepStrictEqual(check(crossing), expected);
});
