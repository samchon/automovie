import { AutoMovieGeometryLoftTopology } from "@automovie/geometry";

import type { IHumanPolygonTopology } from "./IHumanPolygonTopology";

/**
 * Close an existing ring with the original oriented crown fan.
 */
export function capHumanPolygonRing(
  context: IHumanPolygonTopology,
  ring: readonly number[],
  apex: number,
  top: boolean,
): void {
  AutoMovieGeometryLoftTopology.cap(context.indices, ring, apex, top);
}
