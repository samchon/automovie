import { AutoMovieGeometryLoftTopology } from "@automovie/geometry";

import type { IHumanPolygonTopology } from "./IHumanPolygonTopology";

/**
 * Join monotone cyclic phase rings using the original advancing-edge zipper.
 */
export function zipHumanPolygonRings(
  context: IHumanPolygonTopology,
  lower: readonly number[],
  lowerPhases: readonly number[],
  upper: readonly number[],
  upperPhases: readonly number[],
): void {
  AutoMovieGeometryLoftTopology.zipper(
    context.indices,
    lower,
    lowerPhases,
    upper,
    upperPhases,
  );
}
