import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import { SETTLED_COLLISION_LIMITS } from "./SETTLED_COLLISION_LIMITS";

/**
 * Collision work per placed sample. Interactive playback may defer a pair it
 * cannot finish within a frame; a capture or delivery settles the same scene
 * without a work limit.
 *
 * The viewer limits give collision at most about 7.5 ms of a 60 Hz frame,
 * leaving room for motion checks and the render: 2.5 ms collecting parts, 2 ms
 * of comparisons at 2.4 µs each, and 1.5 ms each of surface triangles at 0.24
 * µs and posed vertices at up to 0.49 µs, measured with unlimited work on a
 * 1,024-member formation crossed by a growing barrier and on overlapping closed
 * meshes of growing density. A real formation, wall, bed and rope film peaks at
 * 384 comparisons, 221 posed vertices and no surface triangles. No measured
 * scene spends swept cells.
 */
export const PLACED_COLLISION_LIMITS: Record<
  IAutoMovieRenderDrawScene.IPlacedSample["mode"],
  AutoMovieRenderInspection.IPlacedSceneCollisionLimits
> = {
  viewer: {
    comparisons: 850,
    posedVertices: 3_000,
    surfaceTriangles: 6_300,
    sweptCells: 256,
    // Collecting a part costs about 6.4 µs (6.4 ms per 1,024 formation members),
    // which no other limit bounds; 400 parts keep collection near 2.5 ms.
    parts: 400,
  },
  capture: SETTLED_COLLISION_LIMITS,
  delivery: SETTLED_COLLISION_LIMITS,
};
