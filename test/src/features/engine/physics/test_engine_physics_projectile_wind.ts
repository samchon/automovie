import {
  AutoMovieEngineAir,
  AutoMovieEnginePhysicalProjectile,
} from "@automovie/engine";
import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileContinue,
  IAutoMovieProjectileFirstContact,
  IAutoMovieProjectileFlight,
  IAutoMovieProjectileState,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";

import { nclose } from "../../internal/nclose";

/**
 * A ball's quadratic drag responds to the local air velocity on the flight clock.
 *
 * Scenarios:
 *
 * 1. A ball initially at rest approaches a constant tailwind at the analytic
 *    coast rate. Shuffled reads of the prepared flight do not read the field.
 * 2. A spatially varying gust carries the ball to an interior speed peak. The
 *    prepared speed bound includes that peak and the sweep reaches a plane at
 *    the expected second. A pass with no speed loss preserves the gust clock.
 * 3. Zero drag ignores the wind and keeps the ball at rest.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the constant and varying fields, the contact and continuation clock and the zero-drag boundary.
 * @evidence contracts/development/testing.md#behavioral-verification Uses the public preparation, contact and continuation entries with synthetic wind fields and a fixed plane.
 * @evidence contracts/development/testing.md#independent-expectations Integrates constant relative drag and a signed sine-squared acceleration analytically and compares the resulting positions, velocities and contact time.
 */
export function test_engine_physics_projectile_wind(): void {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let windReads: number = 0;
  const tailwind: IAutoMovieProjectile = {
    origin: zero,
    velocity: zero,
    gravity: zero,
    drag: {
      area: 1,
      coefficient: 1,
      mass: 1,
      density: 2,
      wind: (): IAutoMovieVector3 => {
        ++windReads;
        return { x: 2, y: 0, z: 0 };
      },
    },
  };
  const flight: IAutoMovieProjectileFlight =
    AutoMovieEnginePhysicalProjectile.dragFlight(tailwind, 1);
  const at: (t: number) => IAutoMovieProjectileState =
    AutoMovieEngineAir.prepareProjectile({ ...tailwind, flight });
  const preparedReads: number = windReads;
  for (const t of [1, 0.21, 0, 0.8, 0.21]) {
    const state: IAutoMovieProjectileState = at(t);
    TestValidator.predicate(
      `wind-relative coast at ${t} s`,
      nclose(state.position.x, 2 * t - Math.log1p(2 * t), 2e-7) &&
        nclose(state.velocity.x, 2 - 2 / (1 + 2 * t), 2e-7),
    );
  }
  TestValidator.predicate(
    "finite prepared reads use stored output",
    preparedReads > 0 && windReads === preparedReads,
  );

  const gust: IAutoMovieProjectile = {
    ...tailwind,
    drag: {
      ...tailwind.drag!,
      wind: (point: IAutoMovieVector3, t: number): IAutoMovieVector3 => {
        const time: number = Math.min(1, t);
        const expected: IGustState = gustState(time);
        return {
          x:
            expected.velocity -
            2 * Math.sin(2 * Math.PI * time) -
            0.3 * (point.x - expected.position),
          y: 0,
          z: 0,
        };
      },
    },
  };
  const gustAt: (t: number) => IAutoMovieProjectileState =
    AutoMovieEngineAir.prepareProjectile(gust);
  for (const t of [0.75, 0.15, 0.5, 1]) {
    const observed: IAutoMovieProjectileState = gustAt(t);
    const expected: IGustState = gustState(t);
    TestValidator.predicate(
      `gust at ${t} s uses the world point and the flight clock`,
      nclose(observed.position.x, expected.position, 2e-6) &&
        nclose(observed.velocity.x, expected.velocity, 2e-6),
    );
  }
  const plane: IAutoMovieProjectileFirstContact.ICollider =
    AutoMovieEnginePhysicalProjectile.planeCollider(
      "screen",
      { x: -0.25, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
    );
  const options: IAutoMovieProjectileFirstContact.IOptions = {
    radius: 0,
    thickness: 0.01,
  };
  const span: IAutoMovieProjectileFirstContact.ISpan = { start: 0, end: 1 };
  const speedAt: (span: IAutoMovieProjectileFirstContact.ISpan) => number =
    AutoMovieEnginePhysicalProjectile.prepareContactSpeed(gust, options);
  const bound: number = speedAt(span);
  TestValidator.predicate(
    "finite contact bound includes the interior speed peak",
    bound >= 1 - 2e-6 && bound < 1.01,
  );
  assert.throws(() => speedAt({ start: 0, end: Infinity }), RangeError);
  const { hit, projectile }: AutoMovieEnginePhysicalProjectile.IFlightContact =
    AutoMovieEnginePhysicalProjectile.firstContactFlight(
      gust,
      [plane],
      span,
      options,
    );
  assert(hit !== null);
  TestValidator.predicate(
    "plane at the speed peak",
    nclose(hit.time, 0.5, 1e-3),
  );
  const passed: IAutoMovieProjectileContinue.ISegment =
    AutoMovieEnginePhysicalProjectile.prepareContinueFlight(projectile, {
      kind: "pass",
      loss: 0,
    })(hit);
  const state: IAutoMovieProjectileState =
    AutoMovieEnginePhysicalProjectile.prepareContinued(passed)(0.75);
  const expected: IGustState = gustState(0.75);
  TestValidator.predicate(
    "a continuation keeps the original wind clock",
    nclose(state.position.x, expected.position, 2e-6) &&
      nclose(state.velocity.x, expected.velocity, 2e-6),
  );

  const still: IAutoMovieProjectileState = AutoMovieEngineAir.prepareProjectile(
    {
      ...tailwind,
      drag: { ...tailwind.drag!, coefficient: 0 },
    },
  )(1);
  TestValidator.predicate(
    "a zero coefficient ignores the air field",
    still.position.x === 0 &&
      still.velocity.x === 0 &&
      windReads === preparedReads,
  );
}

interface IGustState {
  position: number;
  velocity: number;
}

/** Integral of the signed sine-squared acceleration from rest. */
function gustState(t: number): IGustState {
  const phase: number = 4 * Math.PI * t;
  const ripple: number = (1 - Math.cos(phase)) / (8 * Math.PI ** 2);
  const rate: number = Math.sin(phase) / (2 * Math.PI);
  const after: number = t - 0.5;
  return t <= 0.5
    ? { position: -(t ** 2) + ripple, velocity: -2 * t + rate }
    : {
        position: -0.25 + after ** 2 - after - ripple,
        velocity: 2 * t - 2 - rate,
      };
}
