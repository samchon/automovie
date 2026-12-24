import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieBallisticSolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { flightTimeAtSpeed } from "./flightTimeAtSpeed";
import { launchToReach } from "./launchToReach";

/**
 * Earliest drag-free flight between distinct world marks, with +Y up.
 * Speed in m/s constrains either the whole launch or its XZ projection.
 * Return null for an unreachable mark or an unrepresentable solution.
 */
export function solveBallFlight(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  speed: number,
  constraint: "total" | "horizontal",
): IAutoMovieBallisticSolution | null {
  if (speed <= 0) return null;
  const delta: IAutoMovieVector3 = V.subtract(to, from);
  if (V.length(delta) === 0) return null;
  const time: number | null = constraint === "horizontal"
    ? Math.hypot(delta.x, delta.z) / speed
    : flightTimeAtSpeed(delta, speed, "low");
  if (time === null || time <= 0 || Math3.overflowsBinary64(time)) return null;
  const velocity: IAutoMovieVector3 = launchToReach(delta, time);
  return !Math3.overflowsBinary64(V.length(velocity))
    ? { time, velocity }
    : null;
}
