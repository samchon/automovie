import { TestValidator } from "@nestia/e2e";
import type { IQuery as IHumanArmConnectQuery } from "../../../../../packages/motions/src/internal/arm-trajectory/solver/human-arm-connect/IQuery";
import { connect as humanArmConnectConnect } from "../../../../../packages/motions/src/internal/arm-trajectory/solver/human-arm-connect/connect";

/**
 * Binary64 error for subtracting and multiplying numbers of magnitude at most
 * ten before checking a velocity bound: four rounded operations consume at most
 * four units of roundoff at that magnitude.
 */
const RATE_ROUNDING: number = 4 * 10 * Number.EPSILON;

/**
 * RRT-Connect meets an obstacle at its actual time and joins valid poses
 * without surpassing the rate bound.
 *
 * Scenarios:
 *
 * 1. The straight line from (-1, 0) to (1, 1) is blocked between 0.4 and 0.6
 *    seconds. The route can cross earlier; reaching 0.3 by 0.4 takes at least
 *    3.25 units/s, below the limit of 10.
 * 2. An invalid goal returns null.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines timed route admission with exact endpoints, collision avoidance and rate ceiling.
 * @evidence contracts/development/testing.md#behavioral-verification Runs the connector between two typed configurations through a moving gate and tries an invalid goal.
 * @evidence contracts/development/testing.md#independent-expectations Direct travel crosses the blocked 0.4–0.6 s window; a valid detour keeps each sampled edge clear and below the declared rate 10.
 */
export function test_motions_posture_arm_connect(): void {
  function valid(q: readonly number[]): boolean {
    return q[1]! < 0.4 || q[1]! > 0.6 || q[0]! >= 0.3;
  }
  const query: IHumanArmConnectQuery = {
    start: [-1, 0],
    goal: [1, 1],
    low: [-2],
    high: [2],
    discs: [],
    valid,
    scale: 1,
    velocities: [10],
  };
  const found: number[][] | null = humanArmConnectConnect(query);
  TestValidator.predicate(
    "a route with an interior detour",
    found !== null && found.length > 2,
  );
  const path: number[][] = found!;
  TestValidator.equals(
    "the route's endpoints",
    [path[0], path.at(-1)],
    [[...query.start], [...query.goal]],
  );
  TestValidator.predicate(
    "every edge respects time, rate and the gate",
    path.slice(1).every((after: number[], i: number): boolean => {
      const before: number[] = path[i]!;
      const dt: number = after[1]! - before[1]!;
      if (dt <= 0 || Math.abs(after[0]! - before[0]!) > 10 * dt + RATE_ROUNDING)
        return false;
      // At least one full validation substep separates the tested gate's
      // interior from each edge of the authored time restriction.
      const low: number = Math.max(before[1]!, 0.42);
      const high: number = Math.min(after[1]!, 0.58);
      if (low > high) return true;
      function at(seconds: number): number {
        return (
          before[0]! + ((after[0]! - before[0]!) * (seconds - before[1]!)) / dt
        );
      }
      return Math.min(at(low), at(high)) >= 0.3 - RATE_ROUNDING;
    }),
  );
  TestValidator.equals(
    "the invalid endpoint is refused",
    humanArmConnectConnect({ ...query, goal: [0, 0.5] }),
    null,
  );
}
