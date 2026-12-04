import { collectCollisionParts as collectCollisionPartsImplementation } from "../collision-inspection/collectCollisionParts";
import type { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";

/**
 * Read every visible drawn object of one placed layer as collision parts.
 *
 * @param layer The placed layer and its source-owned identities.
 * @param budget Posed vertices for exact skin bounds and surfaces, and an
 *   optional part allowance charged per collected part.
 * @returns Parts in traversal order, lazy surfaces and collection coverage.
 */
export function collectPlacedCollisionParts(
  layer: AutoMovieRenderInspectionGeometry.ILayer,
  budget: AutoMovieRenderInspectionGeometry.ICollisionCollectionBudget,
): AutoMovieRenderInspectionGeometry.IResult {
  return collectCollisionPartsImplementation(layer, budget);
}
