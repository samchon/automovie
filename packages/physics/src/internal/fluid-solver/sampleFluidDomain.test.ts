import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieFluidDomain } from "@automovie/interface";

import { sampleFluidDomain } from "./sampleFluidDomain";

const lake: IAutoMovieFluidDomain = {
  version: 1,
  id: "lake",
  units: "meter",
  grid: { columns: 1, rows: 1, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
  solver: {
    fixedStepDuration: 0.1,
    gravity: 10,
    drag: 0,
    dryDepth: 0,
    referenceDepth: 1,
    maxSteps: 10,
  },
  boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
  bed: [0],
  depth: [1],
  solid: [false],
  sources: [],
  drains: [],
  emitters: [],
};

test("reads the last step that has begun, and the step itself at a rounded multiple", () => {
  assert.equal(sampleFluidDomain(lake, 0.25).step, 2);
  // 0.3 / 0.1 is 2.9999999999999996, but 0.3 is three steps but for the rounding.
  assert.equal(sampleFluidDomain(lake, 0.3).step, 3);
  // A second before that by more than the rounding still belongs to step 2.
  assert.equal(sampleFluidDomain(lake, 0.3 - 1e-12).step, 2);
  assert.equal(sampleFluidDomain(lake, 1).step, 10);
});

test("reads step zero before the clock's origin", () => {
  assert.equal(sampleFluidDomain(lake, -5).step, 0);
});

test("holds the state of a step until the next one", () => {
  const domain: IAutoMovieFluidDomain = {
    ...lake,
    grid: { ...lake.grid, columns: 2 },
    bed: [0, 0],
    depth: [1, 0.5],
    solid: [false, false],
  };
  // The surface falls 0.5 m over 1 m, so step one runs with 0.1 * 10 * 0.5 = 0.5 m/s and takes 0.5 * 1 m * 0.1 = 0.05 m³.
  // Step two adds the fall of 0.4 m that is left: 0.9 m/s, 0.9 * 0.95 m * 0.1 = 0.0855 m³.
  for (const [time, step, speed, given] of [[0.099, 0, 0, 0], [0.1, 1, 0.5, 0.05], [0.199, 1, 0.5, 0.05], [0.2, 2, 0.9, 0.1355]] as const) {
    const { step: read, velocityX, depth } = sampleFluidDomain(domain, time);
    assert.equal(read, step);
    assert.ok(Math.abs(velocityX[1]! - speed) < 1e-12 && Math.abs(depth[0]! - (1 - given)) < 1e-12 && Math.abs(depth[1]! - (0.5 + given)) < 1e-12);
  }
});

test("stands as at its last step for a second behind it", () => {
  assert.deepEqual(sampleFluidDomain(lake, 1.1), sampleFluidDomain(lake, 1));
});
