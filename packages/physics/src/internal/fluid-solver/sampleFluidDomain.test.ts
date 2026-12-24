import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieFluidDomain } from "@automovie/interface";

import { sampleFluidDomain } from "./sampleFluidDomain";
import { simulateFluidDomain } from "./simulateFluidDomain";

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

test("reads the step floor(time / dt + 1e-9)", () => {
  assert.equal(sampleFluidDomain(lake, 0.25).step, 2);
  // 0.3 / 0.1 is 2.9999999999999996; the allowance lifts it to step 3.
  assert.equal(sampleFluidDomain(lake, 0.3).step, 3);
  assert.equal(sampleFluidDomain(lake, 1).step, 10);
});

test("reads step zero before the clock's origin", () => {
  assert.equal(sampleFluidDomain(lake, -5).step, 0);
});

test("returns the simulated state of the step a moving domain's second snaps down to", () => {
  const domain: IAutoMovieFluidDomain = {
    ...lake,
    grid: { ...lake.grid, columns: 2 },
    bed: [0, 0],
    depth: [1, 0.5],
    solid: [false, false],
  };
  assert.deepEqual(sampleFluidDomain(domain, 0.1 * 4.75), simulateFluidDomain(domain, 4));
  assert.notDeepEqual(simulateFluidDomain(domain, 4), simulateFluidDomain(domain, 5));
});

test("refuses a second past the declared budget", () => {
  assert.throws(() => sampleFluidDomain(lake, 1.1), {
    message: 'fluid domain "lake" cannot be seeked to step 11: the declared budget stops at 10',
  });
});
