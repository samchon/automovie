import type { IAutoMovieMotionMoved } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsFluid as Fluid } from "../../physics/AutoMoviePhysicsFluid";

const center = { x: 3, y: 2, z: 4 };
const input = { id: "pool", center, width: 6, length: 4, columns: 3, rows: 2,
  depth: 1, fixedStepDuration: 1 / 30, end: 1 };
function field(read: (x: number, z: number) => number): IAutoMovieMotionMoved.ISurface {
  return { at: () => (x, z) => ({
    height: read(x, z), normal: { x: 0, y: 1, z: 0 }, velocity: { x, y: 0, z },
  }) };
}

test("wake depth belongs to cell centres, including the last row of a rectangular pool", () => {
  const pool = Fluid.preparePool(input);
  assert.ok(pool.success);
  const calls: number[][] = [];
  const read = pool.value.wake(field((x, z) => {
    calls.push([x, z]);
    return z + 1;
  }), 0);
  const result = read(center, 1, 3);
  assert.ok(result.success);
  assert.deepEqual(calls, [[-2, -1], [0, -1], [2, -1], [-2, 1], [0, 1], [2, 1]]);
  assert.deepEqual(result.value.mesh.positions.filter((_, i) => i % 3 === 1),
    [2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4]);
  const dry = pool.value.wake(field(() => -1), 0)(center, 0.5, 1);
  assert.ok(!dry.success && dry.value === null);
  assert.deepEqual(dry.errors[0]!.location, { subject: "pool", filmTime: 0.5, point: { x: 1, y: 2, z: 3 } });
});

test("a declared wave spacing refines both axes and reads each ocean vertex once", () => {
  const wave = { length: 4, amplitude: 1, direction: { x: 1, y: 0, z: 0 }, steepness: 0 };
  const waves = { cellsPerWave: 4, field: { type: "gerstner", level: 2, waves: [wave] } } as const;
  const pool = Fluid.preparePool({ ...input, waves });
  assert.ok(pool.success);
  assert.deepEqual(pool.value.domain.grid, {
    columns: 6, rows: 4, cellX: 1, cellZ: 1, origin: { x: 0, y: 1, z: 2 },
  });
  let count = 0;
  const result = pool.value.ocean(field((x, z) => { ++count; return x + z; }), 0, 2);
  assert.equal(count, 35);
  assert.equal(result.mesh.indices, pool.value.rest.mesh.indices);
  assert.deepEqual(result.bounds, { min: { x: 0, y: 2, z: 2 }, max: { x: 6, y: 12, z: 6 } });
  assert.deepEqual(result.flow.slice(-2), [6, 6]);
  assert.equal(Fluid.preparePool({ ...input, waves: { ...waves, cellsPerWave: 1e9 } }).success, false);
  assert.equal(Fluid.preparePool({ ...input, fixedStepDuration: 1 }).success, false);
});
