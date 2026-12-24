import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMath as MathOps,
} from "@automovie/geometry";
import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieResult,
  IAutoMovieTrajectoryIntegrationError,
  IAutoMovieVector3,
} from "@automovie/interface";

import { integrateMotionTrajectoryDynamics } from "../motion-trajectory/integration/integrateMotionTrajectoryDynamics";
import type { IAirDescentStage } from "./IAirDescentStage";
import { freeFallTime } from "./freeFallTime";

/**
 * Descend `drop` metres against the drag `k(t) |v| v`, or for `limit` seconds
 * when that ends first.
 *
 * The body has passed its last apex when it reaches the drop, so its height
 * crosses the landing once. A descent without a limit is integrated in windows
 * of the time that the same fall takes in a vacuum, which drag only lengthens.
 *
 * @param velocity Velocity at the start, m/s.
 * @param drop Metres down to the landing, positive.
 * @param coefficient Drag per mass `rho Cd A / (2 m)` in 1/m, by the second.
 * @param limit The stage's last second.
 */
export function descendThroughAir(
  velocity: IAutoMovieVector3,
  drop: number,
  coefficient: (second: number) => number,
  limit?: number,
): IAutoMovieResult<IAirDescentStage, IAutoMovieTrajectoryIntegrationError, null> {
  const window: number = limit ?? freeFallTime(drop, velocity.y);
  const spans: IAutoMovieIntegrateMotionTrajectory.ITrajectory[] = [];
  let state: readonly number[] = [0, 0, 0, velocity.x, velocity.y, velocity.z];
  let seconds: number;
  let landed: boolean;
  for (;;) {
    const start: number = spans.length * window;
    const end: number = start + window;
    const solved = integrateMotionTrajectoryDynamics({
      start,
      end,
      x0: state,
      // Metres and metres per second for each step.
      tolerance: { relative: 0, absolute: 1e-7 },
      f(second, x) {
        const drag: number = coefficient(second) * Math.hypot(x[3]!, x[4]!, x[5]!);
        return { dx: [x[3]!, x[4]!, x[5]!, -drag * x[3]!, -Gravity.STANDARD - drag * x[4]!, -drag * x[5]!] };
      },
    });
    if (!solved.success)
      return { success: false, value: null, errors: solved.errors };
    const span: IAutoMovieIntegrateMotionTrajectory.ITrajectory = solved.value;
    spans.push(span);
    state = span.at(end).x;
    landed = state[1]! <= -drop;
    seconds = landed
      ? MathOps.bracketedRoot((second) => span.at(second).x[1]! + drop, start, end, 1e-10)
      : end;
    if (landed || limit !== undefined) break;
  }
  return {
    success: true,
    value: {
      seconds,
      landed,
      at(second) {
        const { x } = spans[Math.min(spans.length - 1, Math.floor(second / window))]!.at(
          second,
        );
        return {
          position: { x: x[0]!, y: x[1]!, z: x[2]! },
          velocity: { x: x[3]!, y: x[4]!, z: x[5]! },
        };
      },
    },
  };
}
