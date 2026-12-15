import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";

/** Work a capture or delivery may spend: never a reason to defer a check. */
export const SETTLED_COLLISION_LIMITS: AutoMovieRenderInspection.IPlacedSceneCollisionLimits =
  {
    comparisons: Number.MAX_SAFE_INTEGER,
    posedVertices: Number.MAX_SAFE_INTEGER,
    surfaceTriangles: Number.MAX_SAFE_INTEGER,
    sweptCells: Number.MAX_SAFE_INTEGER,
  };
