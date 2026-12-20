import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidSpray,
  IAutoMovieFluidSprayParticle,
  IAutoMovieFluidState,
} from "@automovie/interface";

import { simulateFluidDomain } from "../fluid-solver/simulateFluidDomain";
import { fluidDomain } from "../test/motions/fluidDomain";
import { sampleFluidSpray } from "./sampleFluidSpray";

/** A straight-up fountain of two particles a second living one second. */
const fountain: IAutoMovieFluidSpray = {
  id: "jet",
  column: 0,
  row: 0,
  rate: 2,
  lifetime: 1,
  speed: 4,
  direction: { x: 0, y: 3, z: 0 },
  spread: 0,
  size: 0.02,
  seed: 7,
  maxParticles: 10,
  lodDistance: 5,
};

/** One 2 m cell from the origin over a bed at 0.5, under g = 10. */
function basin(sprays: IAutoMovieFluidSpray[]): IAutoMovieFluidDomain {
  return {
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
    sprays,
  };
}

function solved(domain: string = "pond"): IAutoMovieFluidState {
  return {
    domain,
    step: 2,
    time: 1,
    depth: [0.25],
    velocityX: [0, 0],
    velocityZ: [0, 0],
    volume: 1,
    sourceVolume: 0,
    drainVolume: 0,
    outflowVolume: 0,
  };
}

test("places live particles ballistically from the current free surface", () => {
  // At t = 1 the live indices are 1 and 2; index 1 is 0.5 s old:
  // y = 0.75 + 4 * 0.5 - 5 * 0.5², and index 2 is just born at the nozzle.
  assert.deepEqual(sampleFluidSpray({ domain: basin([fountain]), state: solved() }), {
    step: 2,
    time: 1,
    particles: [
      { spray: "jet", index: 1, position: { x: 1, y: 1.5, z: 1 }, size: 0.02, ageRatio: 0.5 },
      { spray: "jet", index: 2, position: { x: 1, y: 0.75, z: 1 }, size: 0.02, ageRatio: 0 },
    ],
  });
});

test("keeps every second index beyond one LOD distance", () => {
  // stride = 1 + floor(5 / 5) = 2 keeps index 2 only.
  const sample = sampleFluidSpray({ domain: basin([fountain]), state: solved(), cameraDistance: 5 });
  assert.deepEqual(sample.particles.map((particle) => particle.index), [2]);
});

test("emits per emitter in declaration order and nothing without emitters", () => {
  const sample = sampleFluidSpray({
    domain: basin([fountain, { ...fountain, id: "mist", maxParticles: 1 }]),
    state: solved(),
  });
  assert.deepEqual(
    sample.particles.map((particle) => [particle.spray, particle.index]),
    [["jet", 1], ["jet", 2], ["mist", 2]],
  );
  assert.deepEqual(sampleFluidSpray({ domain: basin([]), state: solved() }).particles, []);
});

describe("a simulated jet over a 4 x 4 pool", () => {
  // 8 particles per second for 1 s from the centre of cell (1, 1), straight up at 4 m/s.
  const JET: IAutoMovieFluidSpray = { ...fountain, column: 1, row: 1, rate: 8, direction: { x: 0, y: 1, z: 0 }, size: 0.1, seed: 42, maxParticles: 16, lodDistance: 10 };
  /** A 4 x 4 pool of 0.5 m depth at origin (2, 1, -3) with half-metre cells, g = 8, dt = 1/64. */
  const misted = (sprays: IAutoMovieFluidSpray[]): IAutoMovieFluidDomain =>
    fluidDomain({
      id: "jet-basin",
      grid: { columns: 4, rows: 4, cellX: 0.5, cellZ: 0.5, origin: { x: 2, y: 1, z: -3 } },
      solver: { fixedStepDuration: 0.015625, gravity: 8, drag: 0, dryDepth: 0, referenceDepth: 1, maxSteps: 5_000 },
      bed: new Array<number>(16).fill(0),
      depth: new Array<number>(16).fill(0.5),
      solid: new Array<boolean>(16).fill(false),
      sprays,
    });
  const indices = (particles: readonly IAutoMovieFluidSprayParticle[]): number[] => particles.map((particle: IAutoMovieFluidSprayParticle): number => particle.index);
  const near = (a: number, b: number, tolerance: number): boolean => Math.abs(a - b) <= tolerance;
  const samePositions = (a: readonly IAutoMovieFluidSprayParticle[], b: readonly IAutoMovieFluidSprayParticle[], tolerance: number): boolean =>
    a.length === b.length && a.every((particle: IAutoMovieFluidSprayParticle, at: number): boolean => (["x", "y", "z"] as const).every((k): boolean => near(particle.position[k], b[at]!.position[k], tolerance)));
  const DOMAIN: IAutoMovieFluidDomain = misted([JET]);
  // Step 64 is t = 1 s: index 0 is one lifetime old and dead, index 8 launches now.
  const STATE: IAutoMovieFluidState = simulateFluidDomain(DOMAIN, 64);

  test("places the live set on the declared ballistic arc without touching the water", () => {
    assert.ok(STATE.depth.every((value: number): boolean => value === 0.5));
    const sample = sampleFluidSpray({ domain: DOMAIN, state: STATE });
    assert.equal(STATE.time, 1);
    assert.deepEqual(indices(sample.particles), [1, 2, 3, 4, 5, 6, 7, 8]);
    assert.equal(sample.step, 64);
    // Index 6 is 0.25 s old: nozzle (2.75, 1.5, -2.25) + (0, 4 a - 4 a^2, 0).
    const particle: IAutoMovieFluidSprayParticle = sample.particles[5]!;
    assert.equal(particle.spray, "jet");
    assert.ok(samePositions([particle], [{ ...particle, position: { x: 2.75, y: 2.25, z: -2.25 } }], 1e-12));
    assert.ok(near(particle.ageRatio, 0.25, 1e-12) && near(particle.size, 0.1, 1e-12));
  });

  test("keeps the newest survivors under a cap and thins by camera distance deterministically", () => {
    assert.deepEqual(indices(sampleFluidSpray({ domain: misted([{ ...JET, maxParticles: 3 }]), state: STATE }).particles), [6, 7, 8]);
    const thinned = sampleFluidSpray({ domain: DOMAIN, state: STATE, cameraDistance: 25 });
    assert.deepEqual(indices(thinned.particles), [3, 6]);
    assert.ok(samePositions(sampleFluidSpray({ domain: DOMAIN, state: STATE, cameraDistance: 25 }).particles, thinned.particles, 0));
    assert.equal(sampleFluidSpray({ domain: DOMAIN, state: STATE, cameraDistance: -40 }).particles.length, 8);
    // Stride 8 over the live indices 1..8 still keeps index 8.
    assert.deepEqual(indices(sampleFluidSpray({ domain: DOMAIN, state: STATE, cameraDistance: 70 }).particles), [8]);
  });

  test("launches a spread jet on the speed sphere once gravity is removed", () => {
    const spread = sampleFluidSpray({ domain: misted([{ ...JET, spread: 0.75 }]), state: STATE });
    assert.equal(spread.particles.length, 8);
    for (const particle of spread.particles) {
      const age: number = particle.ageRatio;
      const [dx, dy, dz]: number[] = [particle.position.x - 2.75, particle.position.y - 1.5 + 0.5 * 8 * age * age, particle.position.z + 2.25];
      assert.ok(near(Math.hypot(dx!, dy!, dz!), 4 * age, 1e-9));
    }
    assert.ok(spread.particles.some((particle: IAutoMovieFluidSprayParticle): boolean => particle.position.x !== 2.75));
  });

  test("samples the first lifetime and a second emitter at its own cell", () => {
    assert.deepEqual(indices(sampleFluidSpray({ domain: DOMAIN, state: simulateFluidDomain(DOMAIN, 16) }).particles), [0, 1, 2]);
    const two: IAutoMovieFluidDomain = misted([JET, { ...JET, id: "mist", column: 2, row: 2 }]);
    assert.equal(sampleFluidSpray({ domain: two, state: STATE }).particles.filter((p: IAutoMovieFluidSprayParticle): boolean => p.spray === "mist").length, 8);
  });

  test("launches along an axis whose squared length overflows or underflows", () => {
    const unit = sampleFluidSpray({ domain: DOMAIN, state: STATE }).particles;
    for (const factor of [1e200, 1e-200])
      assert.ok(samePositions(sampleFluidSpray({ domain: misted([{ ...JET, direction: { x: 0, y: factor, z: 0 } }]), state: STATE }).particles, unit, 1e-6), `axis scale ${factor}`);
  });
});

test("refuses a state of another domain", () => {
  assert.throws(() => sampleFluidSpray({ domain: basin([]), state: solved("lake") }), {
    message: 'fluid domain "pond" cannot sample spray from a state of "lake"',
  });
});
