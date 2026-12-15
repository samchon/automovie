import type { IAutoMovieSceneCollision } from "@automovie/interface";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { CollisionSolidResult } from "./CollisionSolidResult";
import type { IFindCollisionWitnessProps } from "./IFindCollisionWitnessProps";
import { prepareCollisionSolid } from "./prepareCollisionSolid";

/**
 * Memoize each part's solid: an exact displayed shape or a closed drawn
 * surface, an incomplete outcome when the part bounds no solid, or exhausted
 * work when its surface exceeds the vertex allowance.
 */
export function prepareCollisionSolidLookup(
  parts: ReadonlyMap<string, IAutoMovieSceneCollision.IPart>,
  surfaces: AutoMovieRenderInspectionGeometry.IResult["surfaces"],
): IFindCollisionWitnessProps["solidOf"] {
  // Each evaluated layer and placement owns its memo, including misses.
  const cache: Map<string, CollisionSolidResult> = new Map();
  return (id: string): CollisionSolidResult => {
    const previous: CollisionSolidResult | undefined = cache.get(id);
    if (previous !== undefined) return previous;
    const result: CollisionSolidResult = prepareCollisionSolid(
      parts.get(id),
      surfaces.get(id),
    );
    cache.set(id, result);
    return result;
  };
}
