import { AutoMovieEngineLoftTopology } from "@automovie/engine";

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
  AutoMovieEngineLoftTopology.cap(context.indices, ring, apex, top);
}
