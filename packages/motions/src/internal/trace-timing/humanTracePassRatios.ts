import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTrace,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/**
 * The share of the window at which a path passes each of its laid points,
 * from the instants it passes its stated points.
 *
 * A polyline passes each point at its instant. A rebound passes its `from`
 * point at the first instant and each struck point at the next one, and the
 * risen point between two struck points halfway between their instants.
 *
 * @param seconds The action seconds of the stated points, in order.
 * @returns One ratio per laid point, 0 at `start` and 1 at `end`.
 */
export function humanTracePassRatios(
  context: IAutoMovieMotionHumanActionContext,
  path: IAutoMovieMotionHumanTrace.IPath,
  seconds: readonly number[],
  start: number,
  end: number,
): IAutoMovieResult<readonly number[], IAutoMovieMotionError, null> {
  const stated: number =
    path.type === "polyline"
      ? path.points.length
      : path.type === "rebound"
        ? path.points.length + 1
        : 0;
  if (stated === 0 || seconds.length !== stated)
    return refuseHumanMotion({
      performer: context.subject,
      kind: "parameter",
      axis: "times",
      value: seconds.length,
      reason:
        stated === 0
          ? "a circle is timed by the hand's limits, not at instants"
          : `the path states ${stated} points to pass, and ${seconds.length} instants are given`,
      fix:
        stated === 0
          ? "omit the instants, or trace a polyline"
          : "give one instant for each point the path states, its from point included",
    }, context.offset + start);
  const passes: number[] = [];
  for (const [k, second] of seconds.entries()) {
    if (path.type === "rebound" && k > 1)
      passes.push((seconds[k - 1]! + second) / 2);
    passes.push(second);
  }
  return {
    success: true,
    value: passes.map((second: number): number => (second - start) / (end - start)),
  };
}
