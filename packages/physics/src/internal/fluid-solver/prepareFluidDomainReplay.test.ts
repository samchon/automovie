import type { IAutoMovieFluidDomain, IAutoMovieFluidState } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareFluidDomainReplay } from "./prepareFluidDomainReplay";

/** Unit cells and gravity times step equal to one give exact first-step fluxes. */
const basin: IAutoMovieFluidDomain = {
  version: 1,
  id: "spill",
  units: "meter",
  grid: { columns: 2, rows: 2, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
  solver: {
    fixedStepDuration: 0.125,
    gravity: 8,
    drag: 0,
    dryDepth: 0,
    referenceDepth: 1,
    maxSteps: 12,
  },
  boundaries: { xMin: "wall", xMax: "open", zMin: "wall", zMax: "wall" },
  bed: [0, 0, 0, 0],
  depth: [1, 0, 0.25, 0.5],
  solid: [false, false, false, false],
  sources: [{ id: "tap", column: 0, row: 0, flowRate: 0.25, start: 0, end: 0.75 }],
  drains: [{ id: "sink", column: 1, row: 1, flowRate: 0.125, start: 0, end: null, sillLevel: 0 }],
  emitters: [],
};

/** Each update consults the source schedule once after updating both face fields. */
function observe(domain: IAutoMovieFluidDomain, stride: number) {
  let updates: number = 0;
  const read = prepareFluidDomainReplay({
    ...domain,
    get sources(): IAutoMovieFluidDomain["sources"] {
      ++updates;
      return domain.sources;
    },
  }, { stride });
  return { read, updates: (): number => updates };
}

function fresh(step: number): IAutoMovieFluidState {
  return prepareFluidDomainReplay(basin, { bytes: 0 })(step);
}

test("updates both face fields and balances the tap, drain and open edge", () => {
  // In 64ths of a cubic metre the top left sends 8 east and 6 south.
  // The bottom right sends 1 west, 2 north and 2 over the open edge.
  assert.deepStrictEqual(prepareFluidDomainReplay(basin)(1), {
    domain: "spill",
    step: 1,
    time: 1 / 8,
    depth: [52 / 64, 10 / 64, 23 / 64, 26 / 64],
    velocityX: [0, 1, 0, 0, -0.25, 0.5],
    velocityZ: [0, 0, 0.75, -0.5, 0, 0],
    volume: 111 / 64,
    sourceVolume: 2 / 64,
    drainVolume: 1 / 64,
    outflowVolume: 2 / 64,
  });
});

for (const stride of [1, 4, 5, 12])
  test(`restores full fluid state and repeats no work at stride ${stride}`, () => {
    const { read, updates } = observe(basin, stride);
    for (let step: number = 0; step <= 12; ++step) {
      assert.deepStrictEqual(read(step), fresh(step));
      assert.equal(updates(), step);
    }
    for (let step: number = 12; step >= 0; --step) {
      const before: number = updates();
      const expected: IAutoMovieFluidState = fresh(step);
      const result: IAutoMovieFluidState = read(step);
      assert.deepStrictEqual(result, expected);
      assert.equal(updates() - before, step === 12 ? 0 : step % stride);
      const after: number = updates();
      result.depth.fill(-1);
      result.velocityX.fill(-1);
      result.velocityZ.fill(-1);
      assert.deepStrictEqual(read(step), expected);
      assert.equal(updates(), after);
    }
  });

test("restores a checkpoint after an overflow partway through the cell update", () => {
  // Nine finite inflows at dt = 1/8 overflow the last cell on step seven.
  const { read, updates } = observe({
    ...basin,
    sources: [
      ...basin.sources,
      ...Array.from({ length: 9 }, (_, index) => ({
        id: `surge-${index}`, column: 1, row: 1, flowRate: Number.MAX_VALUE, start: 0.75, end: null,
      })),
    ],
  }, 4);
  const error = { message: 'fluid domain "spill" overflowed binary64 at step 7' };
  assert.throws(() => read(9), error);
  assert.equal(updates(), 7);
  assert.throws(() => read(9), error);
  assert.equal(updates(), 10);
  assert.deepStrictEqual(read(6), fresh(6));
  assert.equal(updates(), 12);
  assert.deepStrictEqual(read(4), fresh(4));
  assert.equal(updates(), 12);
});

test("refuses invalid clocks and undersized history without advancing the lattice", () => {
  // Four depths, twelve faces and three ledgers occupy 152 bytes per checkpoint.
  assert.throws(() => prepareFluidDomainReplay(basin, { stride: 4, bytes: 455 }), RangeError);
  const { read, updates } = observe(basin, 4);
  assert.deepStrictEqual(read(5), fresh(5));
  for (const step of [-1, 1.5, NaN, Infinity, 13])
    assert.throws(() => read(step), /non-negative integer|declared budget/);
  assert.deepStrictEqual(read(5), fresh(5));
  assert.equal(updates(), 5);
});
