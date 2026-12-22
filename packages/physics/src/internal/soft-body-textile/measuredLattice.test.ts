import assert from "node:assert/strict";

import { test } from "vitest";

import { AutoMoviePhysicsSoftBody as Soft } from "../../soft/AutoMoviePhysicsSoftBody";

const zero = { x: 0, y: 0, z: 0 };
const root = { position: { ...zero, x: 4 }, rotation: { ...zero, w: 1 } };
const solver = {
  fixedStepDuration: 1 / 120, referenceSpeed: 1, maxSteps: 120,
  gravity: { ...zero, y: -9.8 }, drag: 0, iterations: 4,
  stiffness: { structural: 1, shear: 1, bend: 1 },
  compliance: { structural: 0, shear: 0, bend: 0 },
};

test("a hoist retains local pins and the whole panel mass in world placement", () => {
  const input: Soft.ITextile = {
    id: "panel", root, panel: { ...root, position: zero },
    textile: { type: "textile", staff: "pole", rows: 3, columns: 3, solver, friction: 0 },
    dimensions: { width: 2, length: 4, thickness: 0.01, arealMass: 2 },
  };
  const result = Soft.textile(input);
  assert.ok(result.success);
  assert.deepEqual(result.value.mass, [1, 2, 1, 2, 4, 2, 1, 2, 1]);
  assert.deepEqual(result.value.rest.slice(0, 3), [5, 0, -2]);
  assert.deepEqual(result.value.anchors.map((row) => row.particle), [0, 1, 2]);
  assert.deepEqual(result.value.anchors[0]!.binding, {
    kind: "node", node: "pole", offset: { x: 1, y: 0, z: -2 },
  });
  assert.equal(Soft.textile({ ...input, dimensions: {} }).success, false);
});

test("a suspended cord keeps its rest length and binds the shorter measured span", () => {
  const input: Soft.ICord = {
    id: "cord", root, from: zero, to: { ...zero, x: 2 }, length: 4, radius: 0.01,
    cord: { type: "cord", owner: "bag", span: "strap", links: 2, mass: 3, solver, friction: 0 },
  };
  const result = Soft.cord(input);
  assert.ok(result.success);
  assert.deepEqual(result.value.rest, [3, 0, 0, 5, 0, 0, 7, 0, 0]);
  assert.deepEqual(result.value.mass, [1, 1, 1]);
  assert.deepEqual(result.value.anchors.map((row) => row.binding), [
    { kind: "node", node: "bag", offset: input.from },
    { kind: "node", node: "bag", offset: input.to },
  ]);
  for (const length of [null, 0, -1, 1])
    assert.equal(Soft.cord({ ...input, length }).success, false);
});
