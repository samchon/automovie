import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieFluidDomain, IAutoMovieFluidState } from "@automovie/interface";

import { STEP_HISTORY_BYTES } from "../step-history/STEP_HISTORY_BYTES";
import type { IFluidReplay } from "./IFluidReplay";
import { prepareFluidDomainReplay } from "./prepareFluidDomainReplay";
import { prepareFluidHistory } from "./prepareFluidHistory";

/** One cubic metre in a cell of 1 m that runs out over its east edge, with a drain in the first step and a tap in the second. */
const basin: IAutoMovieFluidDomain = {
  version: 1,
  id: "basin",
  units: "meter",
  grid: { columns: 1, rows: 1, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
  solver: {
    fixedStepDuration: 0.25,
    gravity: 4,
    drag: 0,
    dryDepth: 0,
    referenceDepth: 1,
    maxSteps: 4,
  },
  boundaries: { xMin: "wall", xMax: "open", zMin: "wall", zMax: "wall" },
  bed: [0],
  depth: [1],
  solid: [false],
  sources: [{ id: "tap", column: 0, row: 0, flowRate: 1, start: 0.25, end: 0.5 }],
  drains: [{ id: "plug", column: 0, row: 0, flowRate: 0.5, start: 0, end: 0.25, sillLevel: 0 }],
  emitters: [],
};

/**
 * The outflow speed and the depth of each step, worked out by hand.
 *
 * With dt g / dx = 1 the speed of a step is the one before and the depth, v' = v + d. A quarter of v' d runs out,
 * the drain takes 1/8 in step one and the tap gives 1/4 in step two. All numbers are fractions of powers of two that
 * binary64 holds, so each step is exact.
 */
const HAND: readonly (readonly [speed: number, depth: number])[] = [
  [0, 1],
  [1, 5 / 8],
  [13 / 8, 159 / 256],
  [575 / 256, 71_391 / 262_144],
  [660_191 / 262_144, 27_727_193_535 / 274_877_906_944],
];

/** The state of a step by the hand calculation. What ran out is what else is missing of the volume. */
function expected(step: number): IAutoMovieFluidState {
  const [speed, depth] = HAND[step]!;
  const [sourceVolume, drainVolume] = [step < 2 ? 0 : 1 / 4, step < 1 ? 0 : 1 / 8];
  return {
    domain: "basin", step, time: step / 4, depth: [depth], velocityX: [0, speed], velocityZ: [0, 0],
    volume: depth, sourceVolume, drainVolume, outflowVolume: 1 + sourceVolume - drainVolume - depth,
  };
}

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

test("the last baked state fits its volume, and checkpoints stop at the first still step", () => {
  let copies = 0;
  const replay: IFluidReplay = {
    depth: Float64Array.of(1), step: 0, stationary: Infinity, volume: 1,
    velocityX: new Float64Array(2), velocityZ: new Float64Array(2),
    drainVolume: 0, sourceVolume: 0, outflowVolume: 0,
  };
  const initial = replay.depth.slice();
  Object.defineProperty(replay.depth, "slice", {
    get() { ++copies; return Float64Array.prototype.slice; },
  });
  // One cell, four faces and four volume values take 72 bytes, including at step zero.
  const fits = Math.floor(STEP_HISTORY_BYTES / 72);
  const states = (n: number) => ({ ...basin, solver: { ...basin.solver, maxSteps: n - 1 } });
  assert.equal(prepareFluidHistory(states(fits), replay, initial, 1, {}), null);
  const seek = prepareFluidHistory(states(fits + 1), replay, initial, 1, {});
  assert.ok(seek);
  assert.equal(seek(0), 0);
  assert.equal(replay.work, undefined);
  assert.equal(seek(2), 2);
  assert.equal(replay.depth[0], 159 / 256);
  assert.equal(copies, 1);
  assert.equal(seek(1), 1);
  assert.equal(replay.depth[0], 5 / 8);

  const closed = {
    ...states(101), sources: [], drains: [], boundaries: { ...basin.boundaries, xMax: "wall" as const },
  };
  replay.depth.set(initial);
  replay.velocityX.fill(0);
  replay.step = 0;
  replay.drainVolume = replay.sourceVolume = replay.outflowVolume = 0;
  replay.volume = 1;
  const still = prepareFluidHistory(closed, replay, initial, 1, { stride: 7 });
  assert.ok(still);
  copies = 0;
  for (const step of [100, 0, 67, 1, 100]) {
    assert.equal(still(step), step);
    assert.equal(replay.step, 0);
    assert.equal(replay.volume, 1);
  }
  assert.equal(copies, 0);
});

test("overflow restores the last complete volume and ledgers on both clocks", () => {
  const source = { ...basin.sources[0]!, start: 0.25, end: 1, flowRate: Number.MAX_VALUE };
  const domain = {
    ...basin, boundaries: { ...basin.boundaries, xMax: "wall" as const },
    sources: Array.from({ length: 5 }, (_, index) => ({ ...source, id: String(index) })),
    drains: [],
  };
  for (const history of [{}, { stride: 2 }]) {
    const read = prepareFluidDomainReplay(domain, history);
    for (const step of [4, 0, 1, 2, Infinity]) {
      const result = read(step);
      const ticks = Math.min(step, 1);
      assert.deepEqual(result, { ...expected(0), step: ticks, time: ticks / 4 });
      result.depth[0] = 4;
      result.velocityX[0] = 1;
    }
  }
});

test("a closed level basin repeats one complete update, including across a seek", (): void => {
  for (const history of [{}, { stride: 7 }]) {
    let reads: number = 0;
    const depth = [1, 1];
    const bed = [0, 0];
    Object.defineProperty(bed, 0, { get: (): number => { ++reads; return 0; } });
    const lake: IAutoMovieFluidDomain = {
      ...basin, grid: { ...basin.grid, columns: 2 }, solver: { ...basin.solver, maxSteps: 100 },
      boundaries: { ...basin.boundaries, xMax: "wall" }, bed, depth, solid: [false, false], sources: [], drains: [],
    };
    const replay = prepareFluidDomainReplay(lake, history);
    depth[0] = 2;
    const start = replay(0);
    assert.equal(reads, 0);
    assert.deepEqual(start.depth, [1, 1]);
    assert.equal(start.volume, 2);
    for (const step of [100, 0, 67, 1, 100]) {
      const state = replay(step);
      assert.deepEqual(state, { ...start, step, time: step / 4 });
      state.depth[0] = 9;
    }
    assert.equal(reads, 1);

    const slope = prepareFluidDomainReplay({ ...lake, bed: [0, 0.5], depth: [1, 1] }, history);
    assert.notDeepEqual(slope(2).velocityX, slope(1).velocityX);
    const tap = prepareFluidDomainReplay({ ...lake, depth: [1, 1], sources: basin.sources }, history);
    assert.equal(tap(1).volume, 2);
    assert.equal(tap(2).volume, 2.25);
    assert.equal(tap(0).volume, 2);
    assert.equal(tap(2).sourceVolume, 0.25);
  }
});

test("reads steps in any order as the hand calculation gives them, and solves each of them once", () => {
  const work: { advances: number } = { advances: 0 };
  const read = prepareFluidDomainReplay(counted(work));
  for (const [step, advances] of [[0, 0], [3, 3], [1, 3], [4, 4], [2, 4], [2, 4], [0, 4], [4, 4]] as const) {
    assert.deepStrictEqual(read(step), expected(step));
    assert.equal(work.advances, advances);
  }
});

for (const stride of [1, 2, 3, 4])
  test(`replays less than one stride of ${stride} for an earlier step`, () => {
    const work: { advances: number } = { advances: 0 };
    const read = prepareFluidDomainReplay(counted(work), { stride });
    for (const step of HAND.keys()) assert.deepStrictEqual(read(step), expected(step));
    assert.equal(work.advances, 4);
    for (const step of [4, 3, 2, 1, 0, 3, 2, 4, 1, 3]) {
      const before: number = work.advances;
      assert.deepStrictEqual(read(step), expected(step));
      assert.ok(work.advances - before <= stride - 1);
    }
  });

test("refuses a stride whose states exceed the byte budget before reading any", () => {
  // One depth, two x faces, two z faces and three ledgers: 64 bytes.
  assert.throws(() => prepareFluidDomainReplay(basin, { stride: 2, bytes: 127 }), {
    name: "RangeError",
    message:
      'fluid domain "basin" keeps 2 states of 64 bytes every 2 steps through step 4: 128 bytes exceed the 127-byte budget',
  });
  assert.deepStrictEqual(prepareFluidDomainReplay(basin, { stride: 2, bytes: 128 })(4), expected(4));
});

test("goes back from a step that it does not have", () => {
  for (const history of [{}, { stride: 3 }]) {
    const read = prepareFluidDomainReplay(basin, history);
    for (const [asked, given] of [[3, 3], [5, 4], [2, 2], [Infinity, 4], [-1, 0], [2.75, 2]] as const)
      assert.deepStrictEqual(read(asked), expected(given));
  }
});
