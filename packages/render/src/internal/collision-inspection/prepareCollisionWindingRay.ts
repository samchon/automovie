import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICollisionTriangleSurface } from "./ICollisionTriangleSurface";
import type { IHierarchy } from "./IHierarchy";
import { countCrossings } from "./countCrossings";
import { hasDirectedCycle } from "./hasDirectedCycle";
import { safeCoordinates } from "./safeCoordinates";

/**
 * Prepare the signed intersection degree of a closed posed triangle chain.
 *
 * On a directed cycle away from the surface the oriented ray crossings sum to
 * its integer winding number. Vertices are welded by exact posed coordinates,
 * so the rest-space closure used to admit a drawn solid cannot admit this
 * faster classification on its own. A ray with an uncertain intersection
 * defers to the original winding sum.
 *
 * @param surface The posed triangle population and its world vertices.
 * @param hierarchy The same population's already prepared triangle boxes.
 * @returns An integer degree read, or undefined where no exact read applies.
 * @see {@link https://users.cs.utah.edu/~ladislav/jacobson13robust/jacobson13robust.pdf}
 */
export function prepareCollisionWindingRay(
  surface: ICollisionTriangleSurface,
  hierarchy: IHierarchy,
): ((point: IAutoMovieVector3) => number | undefined) | undefined {
  if (!hasDirectedCycle(surface)) return undefined;
  return (point: IAutoMovieVector3): number | undefined =>
    safeCoordinates(point)
      ? countCrossings(surface, hierarchy, point)
      : undefined;
}
