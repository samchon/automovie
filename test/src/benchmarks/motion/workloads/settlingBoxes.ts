import type * as Geometry from "@automovie/geometry";
import type * as PhysicsBenchmark from "@automovie/physics/scripts/benchmark";
import assert from "node:assert/strict";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { digest } from "../internal/digest.ts";
import { measure } from "../internal/measure.ts";
import { measureFrames } from "../internal/measureFrames.ts";

interface ISource {
  readonly geometry: typeof Geometry;
  readonly prepareBoxes: typeof PhysicsBenchmark.prepareBoxes;
}

/** Steps per second. */
const RATE = 60;

/** Steps in which the stacks come to rest, and those after the last box is pushed. */
const SETTLE = 120;
const WAKE = 60;

/** Half the edge of a box, metres. */
const HALF = 0.2;

/** Stacks of boxes that come to rest and are woken by a push, one step at a time. */
export const settlingBoxes: IMotionWorkload<ISource> = {
  name: "settling-boxes",
  inputs: [{ count: ["12", "48"] }],
  load: (read: IMotionWorkload.IRead): ISource => ({
    geometry: read<typeof Geometry>("@automovie/geometry"),
    prepareBoxes: read<typeof PhysicsBenchmark>("../../../../packages/physics/scripts/benchmark.ts").prepareBoxes,
  }),
  async run(
    { geometry, prepareBoxes }: ISource,
    { input, seed, report }: IMotionWorkload.ITrial,
  ): Promise<void> {
    const count: number = Number(input.count);
    const columns: number = Math.max(1, Math.ceil(Math.sqrt(count / 3)));
    const contact = { orientation: { x: 0, y: 0, z: 0, w: 1 }, friction: 0.7, restitution: 0 };
    const setup: Parameters<typeof prepareBoxes>[0] = {
      gravity: { x: 0, y: -9.81, z: 0 },
      timestep: 1 / RATE,
      steps: SETTLE + WAKE,
      boxes: [
        // Index zero is the fixed floor.
        { ...contact, mass: null, center: { x: 0, y: -0.5, z: 0 }, halfExtents: { x: 30, y: 0.5, z: 30 } },
        ...Array.from({ length: count }, (_: unknown, index: number) => {
          const layer: number = Math.floor(index / (columns * columns));
          const inLayer: number = index % (columns * columns);
          const jitter: number = (geometry.AutoMovieGeometryMath.seededValue(seed, index) - 0.5) * 0.01;
          return {
            ...contact,
            center: {
              x: inLayer % columns * (HALF * 2.5) + jitter,
              y: HALF + 0.02 + layer * (HALF * 2.05),
              z: Math.floor(inLayer / columns) * (HALF * 2.5) - jitter,
            },
            halfExtents: { x: HALF, y: HALF, z: HALF },
            mass: 1,
          };
        }),
      ],
      velocities: [{ step: SETTLE, box: count, velocity: { x: 2.5, y: 0.5, z: -1.5 } }],
    };
    const build = measure(() => prepareBoxes(setup));
    const steps = (length: number): number[] => Array.from({ length }, (
      _: unknown,
      index: number,
    ): number => index);
    // Each step moves the boxes on, so none may be spent on warming up.
    const settle: measureFrames.IFrameTiming =
      measureFrames((): void => build.value.step(), steps(SETTLE), 0);
    const wake: measureFrames.IFrameTiming =
      measureFrames((): void => build.value.step(), steps(WAKE), 0);
    const bodies = build.value.read();
    assert.equal(bodies.length, count);
    report({
      outcome: "measured",
      inputHash: digest(setup),
      outputHash: digest(bodies.map(({ center, orientation }) => ({ center, orientation }))),
      build: build.timing,
      settle,
      wake,
    });
  },
  required: () => ["outputHash", "build", "settle", "wake"],
};
