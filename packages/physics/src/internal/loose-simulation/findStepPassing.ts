import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFlightBody } from "../free-flight/IFlightBody";
import { findLimitPassing } from "../free-flight/findLimitPassing";
import { rideSolid } from "../free-flight/rideSolid";
import { writeRoot } from "../free-flight/writeRoot";
import type { IPassing } from "../influence/IPassing";
import { layStepMove } from "./layStepMove";

/**
 * Find whether a rigid body passes a limit within a step, along the cubic through its states at both ends.
 *
 * A limit without a bound is read at the end alone, and all of the step stays open.
 *
 * @param before State of the centre of mass at the begin, with the speed that it has within the step.
 * @param after That at the end.
 * @param end Second of the end. What jumps there belongs to the next step.
 */
export function findStepPassing(
  body: IFlightBody,
  limit: AutoMoviePhysicsInfluencePreparing.ILimit,
  before: Float64Array,
  after: Float64Array,
  start: number,
  end: number,
): IPassing {
  const stop: number = AutoMovieGeometryMath.adjacentFloat64(end, false);
  if (limit.bound && stop > start)
    return findLimitPassing(
      body,
      rideSolid(layStepMove(before, after, start, end), before, start, end),
      limit,
      start,
      stop,
    );
  const value: number = limit.over(stop, writeRoot(body, stop, after, 1));
  return {
    second: value > 0 ? stop : null,
    open: value > -Infinity && stop > start ? start : null,
  };
}
