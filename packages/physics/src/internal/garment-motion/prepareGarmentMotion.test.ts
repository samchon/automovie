import { nclose } from "@automovie/config";
import type { IAutoMovieGarmentFabric, IAutoMovieGarmentTopology, IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMoviePhysicsGarmentFabric as Fabric } from "../../garment/AutoMoviePhysicsGarmentFabric";
import type { IGarmentObstacle } from "../garment-barrier/IGarmentObstacle";
import type { IGarmentPin } from "../garment-newton/IGarmentPin";
import { GARMENT_ACTIVATION } from "../garment-wear/GARMENT_ACTIVATION";
import { meshGarmentBody } from "./meshGarmentBody";
import { prepareGarmentMotion } from "./prepareGarmentMotion";

/** Synthetic moduli of a light woven sheet. */
const fabric: IAutoMovieGarmentFabric = {
  id: "sheet", density: 0.2, thickness: 0.001, warp: 800, weft: 400, shear: 50, bending: 0.0001, damping: 0,
};
const SIDE: number = 0.1;
const CELLS: number = 4;
const COUNT: number = (CELLS + 1) ** 2;
const GRAVITY: number = 9.80665;
const INTERVAL: number = 0.01;
const CLEARANCE: number = 0.002;

/** A level square sheet at a height, beside optional surfaces. */
function sheet(height: number, surfaces: readonly IGarmentObstacle[] = []): ReturnType<typeof prepareGarmentMotion> {
  const flat: IAutoMovieVector2[] = [];
  const indices: number[] = [];
  for (let i: number = 0; i <= CELLS; ++i)
    for (let j: number = 0; j <= CELLS; ++j) {
      flat.push({ x: SIDE * i / CELLS, y: SIDE * j / CELLS });
      if (i === CELLS || j === CELLS) continue;
      const a: number = (CELLS + 1) * i + j;
      const b: number = a + CELLS + 1;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const topology: IAutoMovieGarmentTopology = {
    flat, indices, masses: flat.map(() => fabric.density * SIDE * SIDE / COUNT),
    panels: flat.map(() => "sheet"), particles: flat.map((_, i) => i), seams: [], rims: [],
  };
  const prepared = Fabric.prepare(topology, { panels: [{ id: "sheet", grain: { x: 1, y: 0 }, edges: [] }] }, fabric);
  assert.ok(prepared.success, JSON.stringify(prepared));
  return prepareGarmentMotion({
    topology, potential: prepared.value.potential(), fabric, surfaces,
    start: Float64Array.from(flat.flatMap(({ x, y }) => [x, height, y])),
    gravity: { x: 0, y: -GRAVITY, z: 0 }, friction: () => 0, interval: INTERVAL, steps: 200,
  });
}

/** Pins that hold the whole sheet at a height. */
function hold(motion: ReturnType<typeof sheet>, height: number): IGarmentPin[] {
  return Array.from({ length: COUNT }, (_, particle) => ({
    particle, position: { x: motion.positions[3 * particle]!, y: height, z: motion.positions[3 * particle + 2]! },
  }));
}

function heights(motion: ReturnType<typeof sheet>): number[] {
  return Array.from({ length: COUNT }, (_, i) => motion.positions[3 * i + 1]!);
}

/** Let a plate rise under a sheet. Return the sheet's heights over it after each step. */
function lift(): { gaps: number[][]; positions: Float64Array } {
  const [low, high] = [-0.2, 0.3];
  const plate = { clearance: CLEARANCE, indices: [0, 1, 2, 0, 2, 3],
    positions: [low, 0, low, low, 0, high, high, 0, high, high, 0, low] };
  const motion = sheet(CLEARANCE + 2 * GARMENT_ACTIVATION, [plate]);
  const gaps: number[][] = [];
  for (let step: number = 1; step <= 40; ++step) {
    const height: number = 0.1 * INTERVAL * step;
    for (let i: number = 1; i < motion.goal.length; i += 3) motion.goal[i] = height;
    const result = motion.advance({ pins: [] });
    assert.ok(result.done, `step ${step}: ${JSON.stringify(result)}`);
    gaps.push(heights(motion).map((y) => y - height));
  }
  return { gaps, positions: motion.positions.slice() };
}

describe("prepareGarmentMotion", () => {
  it("falls as implicit Euler steps do under gravity alone", () => {
    const motion = sheet(1);
    for (let step: number = 1; step <= 10; ++step) {
      assert.ok(motion.advance({ pins: [] }).done);
      const fallen: number = GRAVITY * INTERVAL ** 2 * step * (step + 1) / 2;
      for (const y of heights(motion)) assert.ok(nclose(y, 1 - fallen, 1e-9), `${y}`);
    }
  });

  it("follows its pins by their share of the mass, reports their force, and falls once they let go", () => {
    const motion = sheet(1);
    let [y, speed] = [1, 0];
    const free = (): number => y + INTERVAL * speed - INTERVAL ** 2 * GRAVITY;
    const expect = (next: number): void => {
      speed = (next - y) / INTERVAL;
      y = next;
      for (const height of heights(motion)) assert.ok(nclose(height, y, 1e-9), `${height} vs ${y}`);
    };
    for (let step: number = 1; step <= 10; ++step) {
      const target: number = 1 + 0.002 * step;
      const pins: IGarmentPin[] = hold(motion, target);
      const next: number = (100 * target + free()) / 101;
      assert.ok(motion.advance({ pins }).done);
      expect(next);
      // Newton's second law of the whole sheet.
      const mass: number = fabric.density * SIDE * SIDE;
      const pull: number = pins.reduce((sum, pin) => sum + motion.reaction(pin).y, 0);
      const inertia: number = 100 * mass * (target - next) / INTERVAL ** 2;
      assert.ok(nclose(pull, inertia, 1e-6), `${pull} vs ${inertia}`);
    }
    for (let step: number = 0; step < 5; ++step) {
      const next: number = free();
      assert.ok(motion.advance({ pins: [] }).done);
      expect(next);
    }
  });

  it("rides on a rising plate without touching it, twice alike", () => {
    const first = lift();
    for (const gap of first.gaps.flat()) assert.ok(gap > CLEARANCE, `${gap}`);
    for (const gap of first.gaps.at(-1)!)
      assert.ok(nclose(gap, CLEARANCE + GARMENT_ACTIVATION, GARMENT_ACTIVATION), `${gap}`);
    assert.deepEqual(lift(), first);
  });

  it("falls freely from the step in which a plate drops away under it", () => {
    const [low, high] = [-0.2, 0.3];
    const motion = sheet(CLEARANCE + 1.5 * GARMENT_ACTIVATION, [{ clearance: CLEARANCE, indices: [0, 1, 2, 0, 2, 3],
      positions: [low, 0, low, low, 0, high, high, 0, high, high, 0, low] }]);
    for (let step: number = 1; step <= 20; ++step) assert.ok(motion.advance({ pins: [] }).done);
    let before: number[] = heights(motion);
    let speeds: number[] = before.map((_, i) => motion.velocities[3 * i + 1]!);
    for (const speed of speeds) assert.ok(nclose(speed, 0, 0.01), `${speed}`);
    for (let step: number = 1; step <= 5; ++step) {
      for (let i: number = 1; i < motion.goal.length; i += 3) motion.goal[i] = -0.02 * step;
      assert.ok(motion.advance({ pins: [] }).done);
      const now: number[] = heights(motion);
      const next: number[] = now.map((y, i) => (y - before[i]!) / INTERVAL);
      // A contact only pushes the sheet up, so one that held any part of it back would slow the centre of its equal
      // masses. The sheet's own forces cancel there, while each particle still springs back from the shape it lay in.
      // The solver ends with the distance of an open pair known to a thousandth of its way and of the activation. All
      // open pairs of a particle weigh no more than it does, so they misplace it by no more than that. A pair of
      // edges, which shares its push as u and 1 - u, multiplies it by u / (u^2 + (1 - u)^2), at most (1 + sqrt(2)) / 2.
      const mean = (read: (i: number) => number): number => now.reduce((sum, _, i) => sum + read(i), 0) / COUNT;
      const gain: number = mean((i) => next[i]! - speeds[i]!);
      const open: number = 1e-3 * (GARMENT_ACTIVATION + mean((i) => Math.abs(now[i]! - before[i]!))) * (1 + Math.SQRT2) / 2;
      assert.ok(nclose(gain, -GRAVITY * INTERVAL, open / INTERVAL), `${step}: ${gain}`);
      [before, speeds] = [now, next];
    }
  });
});

describe("meshGarmentBody", () => {
  it("draws a round shape from outside, no farther off than the cloth's own edges", () => {
    const [radius, halfLength, spacing] = [0.1, 0.2, 0.035];
    const { points, indices } = meshGarmentBody({
      id: "limb", material: "", kind: "capsule", radius, halfLength,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }, spacing);
    assert.equal(indices.length % 3, 0);
    for (const { x, y, z } of points) {
      const off: number = Math.hypot(x, Math.max(0, Math.abs(y) - halfLength), z) - radius;
      // A corner stands off by the sagitta of a side in both directions.
      assert.ok(off > 0 && off < 2 * spacing * spacing / (8 * radius) * 1.1, `${off}`);
    }
  });
});
