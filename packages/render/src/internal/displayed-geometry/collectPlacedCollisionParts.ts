import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import { collectCollisionParts as collectCollisionPartsImplementation } from "../collision-inspection/collectCollisionParts";

/**
 * Collect visible collision parts in traversal order.
 *
 * Keep surfaces lazy and charge the part allowance per part.
 */
export function collectPlacedCollisionParts(
  layer: AutoMovieRenderInspectionGeometry.ILayer,
  budget: AutoMovieRenderInspectionGeometry.ICollisionCollectionBudget,
): AutoMovieRenderInspectionGeometry.IResult {
  return collectCollisionPartsImplementation(layer, budget);
}
