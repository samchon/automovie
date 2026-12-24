import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieFluidDomain, IAutoMovieFluidState } from "@automovie/interface";

import { prepareFluidDomainReplay } from "./prepareFluidDomainReplay";
import { simulateFluidDomain } from "./simulateFluidDomain";

/** A sloped 3 x 2 basin with a timed tap, a drain and an open east edge. */
const basin: IAutoMovieFluidDomain = {
  version: 1,
  id: "basin",
  units: "meter",
  grid: { columns: 3, rows: 2, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
  solver: {
    fixedStepDuration: 0.05,
    gravity: 10,
    drag: 0.5,
    dryDepth: 0.001,
    referenceDepth: 1,
    maxSteps: 12,
  },
  boundaries: { xMin: "wall", xMax: "open", zMin: "wall", zMax: "wall" },
  bed: [0.2, 0.1, 0, 0.3, 0.1, 0],
  depth: [0.8, 0.2, 0, 0.5, 0, 0.1],
  solid: [false, false, false, false, false, false],
  sources: [{ id: "tap", column: 0, row: 1, flowRate: 0.4, start: 0.1, end: 0.3 }],
  drains: [{ id: "plug", column: 1, row: 0, flowRate: 0.2, start: 0, end: null, sillLevel: 0.15 }],
  emitters: [],
};

test("reads steps in any order as replays from zero would", () => {
  const read = prepareFluidDomainReplay(basin);
  for (const step of [0, 3, 4, 12, 2, 2, 7, 0, 12])
    assert.deepStrictEqual(read(step), simulateFluidDomain(basin, step));
});

/** The basin with each step's one pass over its taps counted. */
function counted(work: { advances: number }): IAutoMovieFluidDomain {
  const sources: IAutoMovieFluidDomain["sources"] = [...basin.sources];
  Object.defineProperty(sources, Symbol.iterator, {
    value: function* (this: IAutoMovieFluidDomain["sources"]): Generator<IAutoMovieFluidDomain["sources"][number]> {
      ++work.advances;
      for (let at: number = 0; at < this.length; ++at) yield this[at]!;
    },
  });
  return { ...basin, sources };
}

/** Assert two states equal elementwise, signed zero included. */
function assertSame(actual: IAutoMovieFluidState, expected: IAutoMovieFluidState): void {
  for (const key of ["depth", "velocityX", "velocityZ"] as const) {
    assert.equal(actual[key].length, expected[key].length);
    for (const [at, value] of expected[key].entries()) assert.ok(Object.is(actual[key][at], value), `${key}[${at}]`);
  }
  for (const key of ["step", "time", "volume", "sourceVolume", "drainVolume", "outflowVolume"] as const)
    assert.ok(Object.is(actual[key], expected[key]), key);
}

for (const stride of [1, 4, 12])
  test(`replays less than one stride of ${stride} for an earlier step`, () => {
    const work: { advances: number } = { advances: 0 };
    const read = prepareFluidDomainReplay(counted(work), { stride });
    for (let step: number = 0; step <= 12; ++step) assertSame(read(step), simulateFluidDomain(basin, step));
    assert.equal(work.advances, 12);
    for (const step of [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 9, 2, 12, 5, 7]) {
      const before: number = work.advances;
      assertSame(read(step), simulateFluidDomain(basin, step));
      assert.ok(work.advances - before <= stride - 1);
    }
  });

test("refuses a stride whose states exceed the byte budget before reading any", () => {
  // Six depths, eight x faces, nine z faces and three ledgers: 208 bytes.
  assert.throws(() => prepareFluidDomainReplay(basin, { stride: 4, bytes: 623 }), {
    name: "RangeError",
    message:
      'fluid domain "basin" keeps 3 states of 208 bytes every 4 steps through step 12: 624 bytes exceed the 623-byte budget',
  });
  assertSame(prepareFluidDomainReplay(basin, { stride: 4, bytes: 624 })(12), simulateFluidDomain(basin, 12));
});

test("keeps its state across a refused read", () => {
  const read = prepareFluidDomainReplay(basin);
  read(5);
  assert.throws(() => read(13), {
    message: 'fluid domain "basin" cannot be seeked to step 13: the declared budget stops at 12',
  });
  assert.deepStrictEqual(read(6), simulateFluidDomain(basin, 6));
});
