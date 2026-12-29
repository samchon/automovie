import type { IAutoMovieFluidDomain, IAutoMovieFluidState } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareFluidDomainReplay } from "./prepareFluidDomainReplay";
import { simulateFluidDomain } from "./simulateFluidDomain";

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

test("stands at the last step before an overflow partway through the cell update", () => {
  // Nine finite inflows at dt = 1/8 overflow the last cell on step seven.
  const { read } = observe({
    ...basin,
    sources: [
      ...basin.sources,
      ...Array.from({ length: 9 }, (_, index) => ({
        id: `surge-${index}`, column: 1, row: 1, flowRate: Number.MAX_VALUE, start: 0.75, end: null,
      })),
    ],
  }, 4);
  // The inflows have not begun in step six, so the basin without them has the same state there.
  for (const [asked, given] of [[9, 6], [9, 6], [4, 4], [7, 6], [2, 2], [6, 6]])
    assert.deepStrictEqual(read(asked), fresh(given));
});

test("refuses an undersized history, and gives the nearest step for one that it has not", () => {
  // Four depths, twelve faces and three ledgers occupy 152 bytes per checkpoint.
  assert.throws(() => prepareFluidDomainReplay(basin, { stride: 4, bytes: 455 }), RangeError);
  const { read } = observe(basin, 4);
  for (const [asked, given] of [[5, 5], [-1, 0], [1.5, 1], [Infinity, 12], [13, 12], [5, 5]])
    assert.deepStrictEqual(read(asked), fresh(given));
});

test("solves each step once and none before it is asked, isolates buffers, and catches ledger/total-volume overflow", () => {
  // 1. A read solves the steps up to its own that no read has solved, with independent buffers & checkpoint parity.
  let updates: number = 0;
  const bakedRead = prepareFluidDomainReplay({
    ...basin,
    get sources(): IAutoMovieFluidDomain["sources"] {
      ++updates;
      return basin.sources;
    },
  });
  assert.equal(updates, 0);
  for (const step of [3, 1, 3]) {
    assert.deepStrictEqual(bakedRead(step), fresh(step));
    assert.equal(updates, 3);
  }
  for (const step of [12, 0, 7, 3, 12, 1, 9]) {
    const got: IAutoMovieFluidState = bakedRead(step);
    const expected: IAutoMovieFluidState = fresh(step);
    assert.deepStrictEqual(got, expected);
    got.depth.fill(-99);
    got.velocityX.fill(-99);
    got.velocityZ.fill(-99);
    assert.deepStrictEqual(bakedRead(step), expected, "mutating returned buffers must not corrupt baked state");
  }
  assert.equal(updates, basin.solver.maxSteps, "shuffled playback reads must perform zero additional PDE steps");

  // 2. Two wall-bound unit cells each receiving 1e308 per tick (dt = 1, 1 tick):
  // individual depths stay finite (1e308), but sourceVolume & total volume overflow (2e308 -> Infinity)!
  // The replay stays at the last finite step, which is 0, with finite ledgers.
  const overflowDomain: IAutoMovieFluidDomain = {
    version: 1,
    id: "ledger-overflow",
    units: "meter",
    grid: { columns: 2, rows: 1, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
    solver: {
      fixedStepDuration: 1,
      gravity: 9.81,
      drag: 0,
      dryDepth: 0,
      referenceDepth: 1,
      maxSteps: 2,
    },
    boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
    bed: [0, 0],
    depth: [0, 0],
    solid: [false, false],
    sources: [
      { id: "s0", column: 0, row: 0, flowRate: 1e308, start: 0, end: null },
      { id: "s1", column: 1, row: 0, flowRate: 1e308, start: 0, end: null },
    ],
    drains: [],
    emitters: [],
  };
  for (const read of [
    prepareFluidDomainReplay(overflowDomain),
    prepareFluidDomainReplay(overflowDomain, { stride: 1 }),
  ]) {
    const st: IAutoMovieFluidState = read(1);
    assert.equal(st.step, 0, "overflowing ledger/total-volume step must stand at last finite step 0");
    assert.ok(Number.isFinite(st.volume));
    assert.ok(Number.isFinite(st.sourceVolume));
    assert.ok(Number.isFinite(st.drainVolume));
    assert.ok(Number.isFinite(st.outflowVolume));
    assert.deepEqual(st.depth, [0, 0]);
  }
});

test("sparse puddle visits cells independent of grid size, rests after source ends, and wakes on future source", () => {
  const makePuddle = (size: number): { domain: IAutoMovieFluidDomain; bedReads: () => number } => {
    const cells: number = size * size;
    const rawBed: number[] = new Array<number>(cells).fill(0);
    const depth: number[] = new Array<number>(cells).fill(0);
    const mid: number = size >> 1;
    depth[mid * size + mid] = 0.4;
    depth[mid * size + mid + 1] = 0.2;
    let reads: number = 0;
    const bed: number[] = new Proxy(rawBed, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++reads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const domain: IAutoMovieFluidDomain = {
      version: 1,
      id: `puddle-${size}`,
      units: "meter",
      grid: { columns: size, rows: size, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
      solver: {
        fixedStepDuration: 0.0625,
        gravity: 8,
        drag: 1,
        dryDepth: 0,
        referenceDepth: 1,
        maxSteps: 20,
      },
      boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
      bed,
      depth,
      solid: new Array<boolean>(cells).fill(false),
      sources: [],
      drains: [],
      emitters: [],
    };
    return { domain, bedReads: () => reads };
  };

  const small = makePuddle(12);
  const large = makePuddle(48);
  const stateSmall: IAutoMovieFluidState = prepareFluidDomainReplay(small.domain)(4);
  const stateLarge: IAutoMovieFluidState = prepareFluidDomainReplay(large.domain)(4);
  assert.equal(stateSmall.volume, stateLarge.volume);
  // Sparse frontier reads the exact same number of bed cells on 48x48 as on 12x12 (dense 48x48 would read > 18,000).
  assert.equal(large.bedReads(), small.bedReads());
  assert.ok(large.bedReads() < 1_000, `expected < 1000 bed reads on 48x48 sparse puddle, got ${large.bedReads()}`);

  // Ended source: closed basin settles once the source ends and skips remaining steps.
  const endedBase: IAutoMovieFluidDomain = {
    version: 1,
    id: "ended-source",
    units: "meter",
    grid: { columns: 1, rows: 1, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
    solver: {
      fixedStepDuration: 0.125,
      gravity: 8,
      drag: 1,
      dryDepth: 0,
      referenceDepth: 1,
      maxSteps: 200,
    },
    boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
    bed: [0],
    depth: [0],
    solid: [false],
    sources: [{ id: "tap", column: 0, row: 0, flowRate: 0.5, start: 0, end: 0.25 }],
    drains: [],
    emitters: [],
  };
  const ended = observe(endedBase, 200);
  const endedState: IAutoMovieFluidState = ended.read(200);
  assert.equal(endedState.sourceVolume, 0.125);
  assert.equal(endedState.depth[0], 0.125);
  assert.ok(ended.updates() <= 4, `expected <= 4 steps after source ended, got ${ended.updates()}`);

  // Positive control: a second source starting later at t = 12.5 s (tick 100) still wakes the replay.
  const waking = observe(
    {
      ...endedBase,
      sources: [
        ...endedBase.sources,
        { id: "late", column: 0, row: 0, flowRate: 1, start: 12.5, end: 12.75 },
      ],
    },
    200,
  );
  const wakeState: IAutoMovieFluidState = waking.read(200);
  assert.equal(wakeState.sourceVolume, 0.375);
  assert.equal(wakeState.depth[0], 0.375);
  assert.ok(waking.updates() <= 10, `expected <= 10 steps with idle jump + late wake, got ${waking.updates()}`);
});

test("#8336: simulateFluidDomain matches replay without duplicating initial depth buffer or checkpoint store", () => {
  let depthReads: number = 0;
  const countedBasin: IAutoMovieFluidDomain = {
    ...basin,
    depth: new Proxy(basin.depth, {
      get(target, prop) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++depthReads;
        return Reflect.get(target, prop);
      },
    }),
  };
  const direct = simulateFluidDomain(countedBasin, 5);
  const replayed = prepareFluidDomainReplay(basin)(5);
  assert.deepStrictEqual(direct, replayed);
  // Single pass over domain.depth (4 cells) with zero redundant initial-buffer duplication.
  assert.equal(depthReads, basin.depth.length);

  // Overflow fallback parity: stands at the last finite step (step 6).
  const overflowDomain: IAutoMovieFluidDomain = {
    ...basin,
    sources: [
      ...basin.sources,
      ...Array.from({ length: 9 }, (_, index) => ({
        id: `surge-${index}`, column: 1, row: 1, flowRate: Number.MAX_VALUE, start: 0.75, end: null,
      })),
    ],
  };
  assert.deepStrictEqual(simulateFluidDomain(overflowDomain, 9), fresh(6));
});
