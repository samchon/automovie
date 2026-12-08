import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareWireFlightRoute,
} from "../../human-reaction/wire-flight/prepareWireFlightRoute";
import { polynomialThroughReads } from "../polynomialThroughReads";
import { prepareHumanCurve } from "../prepareHumanCurve";

/**
 * On each straight segment the point is an affine function of arc length.
 * Composing it with the one minimum-jerk clock keeps a quintic on each piece,
 * with boundaries at the inverse clock of each waypoint's distance.
 */
export function prepareRoute(
  points: readonly IAutoMovieVector3[],
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedCurve {
  const route = prepareWireFlightRoute(points, "polyline");
  if (route.total === 0)
    return prepareHumanCurve({
      type: "vector",
      keys: [{ type: "stop", time: start, value: points[0]! }],
    });
  const share = AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  const inverse = AutoMovieEngineMotionSampling.prepareMinimumJerkTime();
  const duration: number = end - start;
  const times: number[] = [...new Set(
    route.lengths.map((distance: number): number =>
      distance === route.total ? end : start + duration * inverse(distance / route.total),
    ),
  )];
  const coefficients: number[] = [];
  for (let i = 1; i < times.length; ++i) {
    const time: number = times[i - 1]!;
    const span: number = times[i]! - time;
    const reads: IAutoMovieVector3[] = [];
    for (let k = 0; k <= 5; ++k)
      reads.push(route.at(route.total * share((time - start + (k * span) / 5) / duration)));
    for (const component of ["x", "y", "z"] as const)
      coefficients.push(...polynomialThroughReads(reads.map((read) => read[component]), span));
  }
  return { times, width: 3, degree: 5, coefficients };
}
