import type { IAutoMovieMotionIndexedCloth, IAutoMovieSoftBodyBoundarySample as Boundary } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsSoftBody as Soft } from "../../soft/AutoMoviePhysicsSoftBody";

const cloth: IAutoMovieMotionIndexedCloth = {
  type: "indexed-cloth", version: 1, units: "meter", id: "panels",
  rest: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0.04, 1, 0, 0.04, 0, 1, 0.04],
  mass: [1, 1, 1, 3, 3, 3], indices: [0, 1, 2, 3, 4, 5],
  solver: { fixedStepDuration: 0.25, gravity: { x: 0, y: 0, z: 0 }, drag: 0, iterations: 1,
    referenceSpeed: 1, maxSteps: 3, stretchCompliance: 0.001 },
  anchors: [], states: [], colliders: [], wind: null, selfCollision: false,
};
const first: Boundary = { step: 0, anchors: [], capsules: [] };
const joined: Boundary = { ...first, step: 1, joins: [{ left: 0, right: 3 }] };

test("a material join balances unequal masses and the free step carries the closing impulse", () => {
  const result = Soft.prepareReplay(cloth, [first, joined, { ...first, step: 2 }]);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const at = result.value.positions;
  assert.equal(at(0.25)[2], 0.03);
  assert.equal(at(0.25)[11], 0.03);
  assert.ok(at(0.5)[2]! > 0.03 && at(0.5)[11]! < 0.03);
});

test("overlapping, out-of-range and over-width joins report structured refusals", () => {
  for (const joins of [
    [{ left: 0, right: 0 }], [{ left: 0, right: 6 }], [{ left: 0, right: 3, width: 0.01 }],
    [{ left: 0, right: 3 }, { left: 3, right: 1 }],
  ]) {
    const result = Soft.prepareReplay(cloth, [first, { ...joined, joins }]);
    assert.ok(!result.success);
    assert.equal(result.errors[0]!.path, "boundaries[1]");
  }
});
