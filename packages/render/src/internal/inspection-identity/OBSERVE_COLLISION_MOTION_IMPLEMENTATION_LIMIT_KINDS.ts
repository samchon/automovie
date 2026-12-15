import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";

/**
 * Every kind of work an observation may spend.
 */
export const OBSERVE_COLLISION_MOTION_IMPLEMENTATION_LIMIT_KINDS: readonly (keyof AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits)[] = [
  "placements",
  "depth",
  "comparisons",
  "posedVertices",
  "surfaceTriangles",
  "parts",
];
