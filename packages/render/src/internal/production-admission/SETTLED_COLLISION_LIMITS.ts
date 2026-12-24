import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";

/** Work a capture or delivery may spend: never a reason to defer a check. */
export const SETTLED_COLLISION_LIMITS: AutoMovieRenderInspection.IPlacedSceneCollisionLimits =
  {
    comparisons: null,
    posedVertices: null,
    surfaceTriangles: null,
    sweptCells: null,
  };
