import {
  AutoMovieEngineAir,
  AutoMovieEnginePhysicalProjectile,
} from "@automovie/engine";
import type {
  IAutoMovieClip,
  IAutoMovieProjectile,
  IAutoMovieProjectileFlight,
  IAutoMovieTrack,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/** Maximum allowed error in a baked position key, metres. */
const KEY: number = 1e-6;

/**
 * A known-duration drag bake integrates each of its chunks once.
 *
 * Scenarios:
 *
 * 1. Bake a 30-second drag flight at 30 fps. Its gravity callback observes
 *    the same number of derivative reads as one finite flight preparation.
 * 2. Read the launch and closing translation keys. Their coordinates agree
 *    with the closed form of horizontal quadratic drag.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Pins repeated drag integration across a chunk boundary and the baked launch and closing values.
 * @evidence contracts/development/testing.md#behavioral-verification Counts gravity reads through the public finite-flight and clip preparation APIs without modifying an engine method.
 * @evidence contracts/development/testing.md#independent-expectations The horizontal displacement is `log(1 + k * v0 * t) / k`, with `v0 = 9` and `k = 0.012` established by the test inputs.
 */
export function test_engine_physics_projectile_drag_bake(): void {
  let gravityReads: number = 0;
  const prop: IAutoMovieProjectile = {
    origin: { x: 2, y: 1, z: 0 },
    velocity: { x: 9, y: 0, z: 0 },
    gravity: {
      get x(): number {
        ++gravityReads;
        return 0;
      },
      y: 0,
      z: 0,
    },
    drag: { area: 0.024, coefficient: 1, density: 1, mass: 1 },
  };
  const end: number = 30;
  const flight: IAutoMovieProjectileFlight =
    AutoMovieEnginePhysicalProjectile.dragFlight(prop, end);
  const chunk: number = AutoMovieEnginePhysicalProjectile.DRAG_CHUNK * flight.step;
  TestValidator.predicate("bake crosses a drag chunk boundary", chunk < end);
  const preparedReads: number = gravityReads;
  gravityReads = 0;

  const baked: IAutoMovieClip = AutoMovieEngineAir.projectileTrajectory(
    "ball",
    prop,
    end,
    30,
  );
  TestValidator.equals(
    "bake prepares each visited chunk once",
    gravityReads,
    preparedReads,
  );
  const translate: IAutoMovieTrack = baked.tracks[0]!;
  const last: number = translate.values.length - 3;
  const expectedX: number = 2 + Math.log1p(0.012 * 9 * end) / 0.012;
  TestValidator.predicate(
    "launch and closing keys use the same drag flight",
    translate.times.length === 901 &&
      translate.times.at(-1) === end &&
      nclose(translate.values[0]!, 2, KEY) &&
      nclose(translate.values[last]!, expectedX, KEY) &&
      nclose(translate.values[last + 1]!, 1, KEY) &&
      nclose(translate.values[last + 2]!, 0, KEY),
  );
}
