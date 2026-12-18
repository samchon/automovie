import type {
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
