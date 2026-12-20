import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareSoftBodyHeldLoads } from "./prepareSoftBodyHeldLoads";

/** A 2 x 1 strip whose one structural edge, slots 1 and 12, rests at 1. */
function strip(): Float64Array {
  const rest: Float64Array = new Float64Array(24).fill(-1);
  rest[1] = 1;
  rest[12] = 1;
  return rest;
}

test("reads the lattice's present edges and scales lambda by 1 / dt^2", () => {
  // dt = 1 / 2 gives scale 4: f = -0.5 * 4 / 2 = -1 on d = (-2, 0, 0).
  const lambda: Float64Array = new Float64Array(24);
  lambda[1] = -0.5;
  const loads: readonly (IAutoMovieVector3 | undefined)[] =
    prepareSoftBodyHeldLoads({
      columns: 2,
      rows: 1,
      restLength: strip(),
      dt: 0.5,
      vertices: null,
    })({
      position: Float64Array.from([0, 0, 0, 2, 0, 0]),
      inverseMass: Float64Array.from([0, 1]),
      lambda,
      bendLambda: new Float64Array(0),
    });
  assert.deepEqual(loads, [{ x: 2, y: 0, z: 0 }]);
});

test("loads nothing through an absent edge", () => {
  const lambda: Float64Array = new Float64Array(24);
  lambda[1] = -0.5;
  const loads: readonly (IAutoMovieVector3 | undefined)[] =
    prepareSoftBodyHeldLoads({
      columns: 2,
      rows: 1,
      restLength: new Float64Array(24).fill(-1),
      dt: 0.5,
      vertices: null,
    })({
      position: Float64Array.from([0, 0, 0, 2, 0, 0]),
      inverseMass: Float64Array.from([0, 1]),
      lambda,
      bendLambda: new Float64Array(0),
    });
  assert.deepEqual(loads, []);
});

test("gives held particles their tether and dihedral shares, lambda grad / dt^2", () => {
  // Particles 0-3 form one bend in z = 0: shared edge 0-1 of unit length, 2 and 3
  // at (1/2, +-1, 0), so grad2 = (0, 0, 1) and grad0 = (0, 0, -1). Particle 5 hangs
  // 2 m below its tether root 4. At dt = 1/2, 1 / dt^2 = 4: the bend's lambda 1/4
  // pushes held 0 and 2 by -+1 N in z, and the tether's lambda -1/2 pulls root 4 by -2 N in y.
  const loads: readonly (IAutoMovieVector3 | undefined)[] = prepareSoftBodyHeldLoads({
    columns: 6,
    rows: 1,
    restLength: new Float64Array(6 * 12).fill(-1),
    dt: 0.5,
    vertices: Int32Array.of(0, 1, 2, 3),
  })({
    position: Float64Array.of(0, 0, 0, 1, 0, 0, 0.5, 1, 0, 0.5, -1, 0, 3, 0, 0, 3, -2, 0),
    inverseMass: Float64Array.of(0, 1, 0, 1, 0, 1),
    lambda: new Float64Array(6 * 12),
    tethers: { root: Int32Array.of(-1, -1, -1, -1, -1, 4), lambda: Float64Array.of(0, 0, 0, 0, 0, -0.5) },
    bendLambda: Float64Array.of(0.25),
  });
  assert.deepEqual(
    Array.from(loads.entries()).filter(([, load]) => load !== undefined),
    [
      [0, { x: 0, y: 0, z: -1 }],
      [2, { x: 0, y: 0, z: 1 }],
      [4, { x: 0, y: -2, z: 0 }],
    ],
  );
});

test("reads the given bend vertices", () => {
  // The right-angle hinge x0 = 0, x1 = (1, 0, 0), x2 = (0, 1, 0), x3 = (0, 0,
  // 1) has gradient (0, 0, 1) on x2, so lambda 1 / 2 at scale 4 pulls (0, 0, 2).
  const loads: readonly (IAutoMovieVector3 | undefined)[] =
    prepareSoftBodyHeldLoads({
      columns: 2,
      rows: 2,
      restLength: new Float64Array(48).fill(-1),
      dt: 0.5,
      vertices: Int32Array.from([0, 1, 2, 3]),
    })({
      position: Float64Array.from([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1]),
      inverseMass: Float64Array.from([1, 1, 0, 1]),
      lambda: new Float64Array(48),
      bendLambda: Float64Array.from([0.5]),
    });
  assert.equal(loads.length, 3);
  assert.deepEqual(loads[2], { x: 0, y: 0, z: 2 });
});
