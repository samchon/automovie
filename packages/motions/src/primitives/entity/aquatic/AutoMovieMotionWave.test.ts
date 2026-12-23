import type {
  IAutoMovieFluidDomain,
  IAutoMovieMotionMoved,
  IAutoMovieWaterSurfaceGerstner,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionWave } from "./AutoMovieMotionWave";
import { playMovement } from "../../../internal/test/motions/entity/playMovement";

/**
 * A single deep-water wave keeps the water within its amplitude about the still
 * level, raises and lowers a fixed point as the film runs, and keeps unit
 * normals.
 */
test("an ocean wave moves the water within its amplitude about the level", (): void => {
  const level: number = 1;
  const amplitude: number = 0.2;
  const surface: IAutoMovieWaterSurfaceGerstner = {
    type: "gerstner",
    level,
    waves: [
      {
        amplitude,
        length: 8,
        direction: { x: 0, y: 0, z: 1 },
        steepness: 0,
      },
    ],
  };
  const moved: ReturnType<typeof playMovement> = playMovement(
    AutoMovieMotionWave.ocean(surface),
  );
  if (!moved.success)
    assert.fail(moved.errors.map((e) => JSON.stringify(e)).join("\n"));
  const water: IAutoMovieMotionMoved.ISurface | undefined =
    moved.value.surface;
  assert.ok(water !== undefined, "the wave shows no surface");
  const heights: number[] = [];
  // A deep-water wave 8 m long takes about 2.3 s to pass: 3 s covers it.
  for (let time: number = 0; time <= 3; time += 0.1) {
    const point: IAutoMovieMotionMoved.ISurfacePoint = water.at(time)(0, 0);
    heights.push(point.height);
    assert.ok(
      Math.abs(point.height - level) <= amplitude + 1e-9,
      `the water leaves its amplitude at ${time} s`,
    );
    const { x, y, z } = point.normal;
    assert.ok(Math.abs(Math.hypot(x, y, z) - 1) <= 1e-9);
    assert.ok(y > 0, `the normal turns down at ${time} s`);
  }
  assert.ok(Math.max(...heights) - level > amplitude / 2, "no crest passes");
  assert.ok(level - Math.min(...heights) > amplitude / 2, "no trough passes");
});

const DOMAIN: IAutoMovieFluidDomain = {
  version: 1,
  id: "basin",
  units: "meter",
  grid: {
    columns: 2,
    rows: 2,
    cellX: 0.5,
    cellZ: 0.5,
    origin: { x: 0, y: 0, z: 0 },
  },
  solver: {
    fixedStepDuration: 1 / 240,
    gravity: 9.80665,
    drag: 0.02,
    dryDepth: 0,
    referenceDepth: 1,
    maxSteps: 2000,
  },
  boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
  bed: [0, 0, 0, 0],
  depth: [1, 1, 1, 1],
  solid: [false, false, false, false],
  sources: [],
  drains: [],
  sprays: [{
    id: "nozzle",
    column: 0,
    row: 0,
    rate: 100,
    lifetime: 0.78,
    speed: 3.6,
    direction: { x: 0.18, y: 1, z: 0.1 },
    spread: 0.17,
    size: 0.027,
    seed: 129,
    maxParticles: 100,
    lodDistance: 35,
  }],
};

/** A spray emitter throws water above the placed patch from its authored start. */
test("spray advances the authored fluid domain with its spray emitter", (): void => {
  const moved = playMovement(AutoMovieMotionWave.spray({ domain: DOMAIN, start: 0.5 }));
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.ok(moved.value.spray !== undefined);
  const sample = moved.value.spray(1);
  assert.ok(sample !== null && sample.particles.length > 0, "nothing flies half a second after the start");
  assert.ok(sample.particles.some(({ position }) => position.y > 1), "no drop rises above the water");
  assert.equal(moved.value.spray(0.4)?.particles.length ?? 0, 0, "water flies before the start");
});
