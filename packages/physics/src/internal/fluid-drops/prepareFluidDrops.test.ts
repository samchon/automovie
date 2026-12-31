import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidEmitter,
  IAutoMovieFluidState,
} from "@automovie/interface";

import { simulateFluidDomain } from "../fluid-solver/simulateFluidDomain";
import { fluidDomain } from "../test/motions/fluidDomain";
import { prepareFluidDrops } from "./prepareFluidDrops";
import { sampleFluidDrops } from "./sampleFluidDrops";

/** A straight-up fountain of two particles a second living one second. */
const fountain: IAutoMovieFluidEmitter = {
  id: "jet",
  column: 0,
  row: 0,
  rate: 2,
  lifetime: 1,
  speed: 4,
  direction: { x: 0, y: 1, z: 0 },
  spread: 0,
  size: 0.02,
  seed: 7,
};

const basin: IAutoMovieFluidDomain = {
  version: 1,
  id: "pond",
  units: "meter",
  grid: { columns: 1, rows: 1, cellX: 2, cellZ: 2, origin: { x: 0, y: 0, z: 0 } },
  solver: {
    fixedStepDuration: 0.5,
    gravity: 10,
    drag: 0,
    dryDepth: 0,
    referenceDepth: 1,
    maxSteps: 10,
  },
  boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
  bed: [0.5],
  depth: [0.25],
  solid: [false],
  sources: [],
  drains: [],
  emitters: [fountain],
};

function solved(time: number, depth: number, domain: string = "pond"): IAutoMovieFluidState {
  return {
    domain,
    step: time * 2,
    time,
    depth: [depth],
    velocityX: [0, 0],
    velocityZ: [0, 0],
    volume: 1,
    sourceVolume: 0,
    drainVolume: 0,
    outflowVolume: 0,
  };
}

test.each([8, 16])("only a living window of launches survives %i births and a rewind", (count): void => {
  let reads = 0;
  const source = { ...fountain, spread: 0.25 };
  const read = prepareFluidDrops({
    ...basin,
    emitters: [{ ...source, get seed() { ++reads; return source.seed; } }],
  });
  const first = read(solved(0, 0.25));
  for (let step = 1; step < count; ++step) {
    const state = solved(step / source.rate, 0.25);
    const now = read(state);
    assert.deepEqual(now, sampleFluidDrops({ domain: { ...basin, emitters: [source] }, state }));
    assert.deepEqual(read(state), now);
  }
  assert.equal(reads, count);
  assert.deepEqual(read(solved(0, 0.25)), first);
  // A rewind regenerates an expired birth rather than retaining the entire history.
  assert.equal(reads, count + 1);
});

test("reads each state's own time and depth, in any order", () => {
  const read = prepareFluidDrops(basin);
  // At t = 0.5 indices 0 and 1 live over a nozzle at 0.5 + 0.5; index 0 is
  // 0.5 s old: y = 1 + 4 * 0.5 - 5 * 0.5².
  assert.deepEqual(read(solved(0.5, 0.5)), {
    step: 1,
    time: 0.5,
    particles: [
      { emitter: "jet", index: 0, position: { x: 1, y: 1.75, z: 1 }, size: 0.02, ageRatio: 0.5 },
      { emitter: "jet", index: 1, position: { x: 1, y: 1, z: 1 }, size: 0.02, ageRatio: 0 },
    ],
  });
  assert.deepEqual(
    read(solved(1, 0.25)).particles.map((particle) => particle.position.y),
    [1.5, 0.75],
  );
});

describe("two simulated emitters over a 4 x 4 pool", () => {
  const JET: IAutoMovieFluidEmitter = { ...fountain, column: 1, row: 1, rate: 8, size: 0.1, seed: 42 };
  const DOMAIN: IAutoMovieFluidDomain = fluidDomain({
    id: "jet-basin",
    grid: { columns: 4, rows: 4, cellX: 0.5, cellZ: 0.5, origin: { x: 2, y: 1, z: -3 } },
    solver: { fixedStepDuration: 0.015625, gravity: 8, drag: 0, dryDepth: 0, referenceDepth: 1, maxSteps: 5_000 },
    bed: new Array<number>(16).fill(0),
    depth: new Array<number>(16).fill(0.5),
    solid: new Array<boolean>(16).fill(false),
    emitters: [JET, { ...JET, id: "mist", column: 2, row: 3, rate: 13, lifetime: 0.5, direction: { x: 2, y: -1, z: 4 }, spread: 0.75, seed: 43 }],
  });
  const FIRST: IAutoMovieFluidState = simulateFluidDomain(DOMAIN, 0);

  test("launches zero-age particles at the authored centres in declaration order into fresh records", () => {
    const read = prepareFluidDrops(DOMAIN);
    const launch = read(FIRST);
    const replay = read(FIRST);
    assert.deepEqual(launch.particles.map((particle) => [particle.emitter, particle.index, particle.ageRatio, particle.position]), [
      ["jet", 0, 0, { x: 2.75, y: 1.5, z: -2.25 }],
      ["mist", 0, 0, { x: 3.25, y: 1.5, z: -1.25 }],
    ]);
    assert.notEqual(replay.particles, launch.particles);
    assert.notEqual(replay.particles[0], launch.particles[0]);
    assert.notEqual(replay.particles[0]!.position, launch.particles[0]!.position);
  });

  test("matches one-off samples across out-of-order seeks", () => {
    const read = prepareFluidDrops(DOMAIN);
    const middle: IAutoMovieFluidState = simulateFluidDomain(DOMAIN, 16);
    const late: IAutoMovieFluidState = simulateFluidDomain(DOMAIN, 64);
    for (const state of [late, middle, FIRST, late])
      assert.deepEqual(read(state), sampleFluidDrops({ domain: DOMAIN, state }), `step ${state.step}`);
  });

  test("reads nothing from a domain without emitters", () => {
    assert.equal(prepareFluidDrops({ ...DOMAIN, emitters: [] })(FIRST).particles.length, 0);
  });
});

test("refuses a state of another domain on read", () => {
  assert.throws(() => prepareFluidDrops(basin)(solved(1, 0.25, "lake")), {
    message: 'fluid domain "pond" cannot sample drops from a state of "lake"',
  });
});
