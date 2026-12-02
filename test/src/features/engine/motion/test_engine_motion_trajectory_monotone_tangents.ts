import {
  AutoMovieEngineMotionTrajectoryPlanner,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * `AutoMovieEngineMotionTrajectoryPlanner.timed` never runs back along a sample interval:
 * its cubic Hermite path's knot tangents are limited to Fritsch and Carlson's
 * monotone region (2α + β ≤ 3, α + 2β ≤ 3), so each interval's position stays
 * between its two samples, even leaving a hold toward a fast next sample.
 *
 * Scenarios, on samples along +X at 0 m (0 s), 1 m (1 s), a hold at 1 m until 2 s, a fast
 * 3 m in 0.2 s, and 1 m more in a second:
 *
 * 1. The path passes through every sample at its second.
 * 2. Sampled every millisecond, x never decreases and every interval stays between
 *    its samples: the cubic leaving the hold does not dip behind 1 m, and the
 *    last interval, whose end tangent the fast interval before it tips
 *    backward, does not overshoot 5 m before settling back onto it.
 * 3. Just after the hold the entity faces +X, the way it then moves, so the hold's
 *    facing is the motion's.
 * 4. A repeated or decreasing sample time reports the offending sample's
 *    `time` field before reading geometry.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the monotone region, sample passes, no-dip property, departure facing and time refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public timed planner with collinear samples and with two invalid time orders, observing whether either reads geometry.
 * @evidence contracts/development/testing.md#independent-expectations Collinear samples ordered along +X require non-decreasing x and +X facing while moving. Both invalid orders first violate strict increase at index 1, so the axis names that sample's public time field.
 */
export function test_engine_motion_trajectory_monotone_tangents(): void {
  const samples: IAutoMovieMotionTrajectory.ISample[] = [
    { time: 0, x: 0, z: 0 },
    { time: 1, x: 1, z: 0 },
    { time: 2, x: 1, z: 0 },
    { time: 2.2, x: 4, z: 0 },
    { time: 3.2, x: 5, z: 0 },
  ];
  const result: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.timed(samples);
  if (result.success === false)
    throw new Error(`${result.axis}: ${result.reason}`);
  const plan: IAutoMovieMotionTrajectory.IPlan = result.plan;
  function x(seconds: number): number {
    return plan.at(seconds).placement.translation.x;
  }

  TestValidator.predicate(
    "the path passes through every sample at its second",
    samples.every(
      (sample: IAutoMovieMotionTrajectory.ISample): boolean =>
        Math.abs(x(sample.time) - sample.x) <= 1e-12,
    ),
  );

  let first: string | null = null;
  let previous: number = x(0);
  for (let k: number = 1; k <= 3200; ++k) {
    const seconds: number = k / 1000;
    const now: number = x(seconds);
    const interval: number = samples.findIndex(
      (sample: IAutoMovieMotionTrajectory.ISample): boolean =>
        sample.time >= seconds,
    );
    const low: number = samples[Math.max(0, interval - 1)]!.x;
    const high: number = samples[interval]!.x;
    if (
      first === null &&
      (now < previous - 1e-12 || now < low - 1e-12 || now > high + 1e-12)
    )
      first = `${seconds} s: x ${now} after ${previous}, interval [${low}, ${high}]`;
    previous = now;
  }
  TestValidator.predicate(
    `x never decreases and every interval stays between its samples (${first ?? "none"})`,
    first === null,
  );

  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    plan.at(2.01).placement.rotation,
    { x: 0, y: 0, z: 1 },
  );
  TestValidator.predicate(
    "the entity faces +X as it leaves the hold",
    forward.x > 0.999 && Math.abs(forward.z) < 0.05,
  );

  let geometryReads: number = 0;
  for (const seconds of [1, 0]) {
    const invalid: IAutoMovieMotionTrajectory.IResult =
      AutoMovieEngineMotionTrajectoryPlanner.timed([
        {
          time: 1,
          get x(): number {
            ++geometryReads;
            return 0;
          },
          z: 0,
        },
        { time: seconds, x: 1, z: 0 },
      ]);
    TestValidator.equals(
      `a sample at ${seconds} cannot follow a sample at 1`,
      invalid.success ? undefined : invalid.axis,
      "samples[1].time",
    );
  }
  TestValidator.equals(
    "invalid times preclude reading geometry",
    geometryReads,
    0,
  );
}
