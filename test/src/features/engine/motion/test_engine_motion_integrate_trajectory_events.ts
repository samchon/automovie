import { AutoMovieEngineMotionTrajectory } from "@automovie/engine";
import type { IAutoMovieIntegrateMotionTrajectory } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * `integrateMotionTrajectory` ends a fixed-step trajectory at an event's root
 * on its Hermite output, so a stop is found once, in closed form between two
 * knots, instead of by integrating again.
 *
 * Scenarios:
 *
 * 1. A slide from rest at 1.5 m/s braking at 3 m/s², state (x, v), with the
 *    falling event v = 0, ends at t = 0.5 s and x = 0.375 m (the motion is a
 *    quadratic, which RK4 and its cubic Hermite reproduce exactly), and reports
 *    event 0 as `stopped`.
 * 2. A rising event that never occurs leaves the trajectory to its asked end,
 *    with no `stopped`.
 */
export function test_engine_motion_integrate_trajectory_events(): void {
  function slide(
    events: readonly IAutoMovieIntegrateMotionTrajectory.IEvent[],
  ): IAutoMovieIntegrateMotionTrajectory.ITrajectory {
    return AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
      f: (
        _t: number,
        x: readonly number[],
      ): IAutoMovieIntegrateMotionTrajectory.IRate => ({
        dx: [x[1]!, -3],
      }),
      x0: [0, 1.5],
      t0: 0,
      t1: 2,
      h: 1 / 30,
      events,
    });
  }

  // 1.
  const stopped: IAutoMovieIntegrateMotionTrajectory.ITrajectory = slide([
    {
      g: (_t: number, x: readonly number[]): number => x[1]!,
      direction: "falling",
    },
  ]);
  TestValidator.predicate(
    "the slide stops at its event",
    stopped.stopped === 0 &&
      Math.abs(stopped.t1 - 0.5) <= 1e-9 &&
      Math.abs(stopped.at(stopped.t1).x[0]! - 0.375) <= 1e-9,
  );

  // 2.
  const free: IAutoMovieIntegrateMotionTrajectory.ITrajectory = slide([
    {
      g: (_t: number, x: readonly number[]): number => x[0]! - 10,
      direction: "rising",
    },
  ]);
  TestValidator.predicate(
    "an event that never occurs leaves the asked end",
    free.stopped === undefined && free.t1 === 2,
  );
}
