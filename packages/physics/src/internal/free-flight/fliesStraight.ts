import { AutoMovieGeometryVectorsOperations } from "@automovie/geometry";

import { standsWithin } from "../loose-simulation/standsWithin";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightWay } from "./IFlightWay";
import { STATE } from "./STATE";
import { keepsForces } from "./keepsForces";

/**
 * Whether a step through solids that slow a body is the same in steps of any length.
 *
 * That is so on a straight way through solids that stand, where each resistance keeps its direction, as long as all
 * other forces are proved to stay the same.
 *
 * @param passed Numbers of the solids that it overlaps.
 */
export function fliesStraight(
  given: Pick<IFlightCase, "solids" | "body" | "outside">,
  passed: ReadonlySet<number>,
  way: IFlightWay,
): boolean {
  if (!keepsForces(given, way)) return false;
  const { solids } = given;
  const { start, end, read } = way;
  const [first, last]: [Float64Array, Float64Array] = [new Float64Array(STATE), new Float64Array(STATE)];
  read(start, first);
  read(end, last);
  const [from, to]: [Float64Array, Float64Array] = [first.subarray(7, 10), last.subarray(7, 10)];
  const across: readonly number[] = AutoMovieGeometryVectorsOperations.cross(from, to);
  // Below the root of the rounding the angle between both is no angle.
  return AutoMovieGeometryVectorsOperations.dot(across, across) <= Number.EPSILON * AutoMovieGeometryVectorsOperations.dot(from, from) * AutoMovieGeometryVectorsOperations.dot(to, to) &&
    [...passed].every((solid) => standsWithin(solids[solid]!, start, end));
}
