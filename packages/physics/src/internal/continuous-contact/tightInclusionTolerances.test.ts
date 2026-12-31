import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsContinuousContact } from "../../operations/AutoMoviePhysicsContinuousContact";

test("tightInclusionTolerances normalizes time vs spatial tolerances by 3 * maxLinf4", () => {
  const v0 = { x: 0, y: 10, z: 0 };
  const v1 = { x: 0, y: -10, z: 0 };
  const f0 = { x: 0, y: 0, z: 0 };
  const f1 = { x: 0.01, y: 0, z: 0 };
  const f2 = { x: 0, y: 0, z: 0.01 };
  const tol = AutoMoviePhysicsContinuousContact.computeVertexFaceTolerances(v0, f0, f1, f2, v1, f0, f1, f2, 1e-6);
  // Displacement is 20 m -> time tol = 1e-6 / (3 * 20) = 1/6e7; edge length is 0.01 m -> u,v = 1e-6 / 0.03.
  assert.ok(Math.abs(tol.time - 1e-6 / 60) < 1e-15);
  assert.ok(Math.abs(tol.u - 1e-6 / 0.03) < 1e-12);
  assert.ok(Math.abs(tol.v - 1e-6 / 0.03) < 1e-12);

  // Stationary edge-edge pair falls back to max tolerances cleanly without division by zero.
  const zeroTol = AutoMoviePhysicsContinuousContact.computeEdgeEdgeTolerances(f0, f0, f0, f0, f0, f0, f0, f0, 1e-6, 0.5, 0.25);
  assert.equal(zeroTol.time, 0.5);
  assert.equal(zeroTol.u, 0.25);
  assert.equal(zeroTol.v, 0.25);
});

const at = (x: number, y: number, z: number) => ({ x, y, z });

/** Whether a width is the quotient, or below it by a rounding. */
const isBelow = (width: number, quotient: number): boolean => width <= quotient && width > quotient * (1 - 1e-12);

test("a remote feature hides neither its own edges nor those of the other", () => {
  // At 2^54 metres the numbers are 4 apart, so a difference with the other feature would lose 1 and 2 metres.
  const far = 2 ** 54;
  const [corner, ...face] = [at(0, 0, 0), at(far, 0, 0), at(far, 1, 0), at(far, 0, 2)] as const;
  const width = AutoMoviePhysicsContinuousContact.computeVertexFaceTolerances(corner, ...face, corner, ...face, 1e-6);
  assert.equal(width.time, 1);
  assert.ok(isBelow(width.u, 1e-6 / 3) && isBelow(width.v, 1e-6 / 6), JSON.stringify(width));

  const [one, two] = [[at(0, 0, 0), at(1, 0, 0)], [at(far, 0, 0), at(far, 2, 0)]] as const;
  const edges = AutoMoviePhysicsContinuousContact.computeEdgeEdgeTolerances(...one, ...two, ...one, ...two, 1e-6);
  assert.equal(edges.time, 1);
  assert.ok(isBelow(edges.u, 1e-6 / 3) && isBelow(edges.v, 1e-6 / 6), JSON.stringify(edges));
});

test("only the relative motion narrows the time", () => {
  const rest = [at(0, 0, 0), at(1, 0, 0), at(0, 1, 0), at(0, 0, 1)] as const;
  const shift = (by: readonly number[]) => rest.map(({ x, y, z }, i) => at(x + by[i]!, y, z)) as unknown as typeof rest;
  for (const compute of [AutoMoviePhysicsContinuousContact.computeVertexFaceTolerances, AutoMoviePhysicsContinuousContact.computeEdgeEdgeTolerances]) {
    // Both features move by 8 metres, so neither moves against the other.
    assert.equal(compute(...rest, ...shift([8, 8, 8, 8]), 1e-6).time, 1);
    // One end of the second feature moves 2 metres more than the rest.
    assert.ok(isBelow(compute(...rest, ...shift([8, 8, 8, 10]), 1e-6).time, 1e-6 / 6));
  }
  // Two corners of a face move by 1 metre, and the fourth corner of its rectangle by 2.
  assert.ok(isBelow(AutoMoviePhysicsContinuousContact.computeVertexFaceTolerances(...rest, ...shift([0, 0, 1, 1]), 1e-6).time, 1e-6 / 6));
});
