import type { AutoMovieRenderInspection } from "../../scene/AutoMovieRenderInspection";

/**
 * Every kind of work an observation may spend.
 */
export const LIMIT_KINDS: readonly (keyof AutoMovieRenderInspection.IPlacedSceneCollisionLimits)[] = [
  "comparisons",
  "posedVertices",
  "surfaceTriangles",
  "sweptCells",
  "parts",
];
