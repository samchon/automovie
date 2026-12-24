import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsContinuousContact as Ccd } from "../../operations/AutoMoviePhysicsContinuousContact";

test("tightInclusionTolerances normalizes time vs spatial tolerances by 3 * maxLinf4", () => {
  const v0 = { x: 0, y: 10, z: 0 };
  const v1 = { x: 0, y: -10, z: 0 };
  const f0 = { x: 0, y: 0, z: 0 };
  const f1 = { x: 0.01, y: 0, z: 0 };
  const f2 = { x: 0, y: 0, z: 0.01 };
  const tol = Ccd.computeVertexFaceTolerances(v0, f0, f1, f2, v1, f0, f1, f2, 1e-6);
  // Displacement is 20 m -> time tol = 1e-6 / (3 * 20) = 1/6e7; edge length is 0.01 m -> u,v = 1e-6 / 0.03.
  assert.ok(Math.abs(tol.time - 1e-6 / 60) < 1e-15);
  assert.ok(Math.abs(tol.u - 1e-6 / 0.03) < 1e-12);
  assert.ok(Math.abs(tol.v - 1e-6 / 0.03) < 1e-12);

  // Stationary edge-edge pair falls back to max tolerances cleanly without division by zero.
  const zeroTol = Ccd.computeEdgeEdgeTolerances(f0, f0, f0, f0, f0, f0, f0, f0, 1e-6, 0.5, 0.25);
  assert.equal(zeroTol.time, 0.5);
  assert.equal(zeroTol.u, 0.25);
  assert.equal(zeroTol.v, 0.25);
});
