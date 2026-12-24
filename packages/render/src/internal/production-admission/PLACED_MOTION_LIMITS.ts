import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import { SETTLED_COLLISION_LIMITS } from "./SETTLED_COLLISION_LIMITS";

/**
 * Motion work per placed sample. Interactive playback places a few extra
 * instants and defers a crossing it cannot settle. A capture or delivery
 * subdivides each frame interval at most twice, into quarters, and reports a
 * pair whose quarter is not proven free of a crossing as deferred coverage
 * (`motion-subdivision-limit`). A pair that stays in contact ends there, for
 * no halving proves it apart. That blocks a delivery only for a layer that
 * requires its collision checks, and no unproven interval reads as clear.
 */
export const PLACED_MOTION_LIMITS: Record<
  IAutoMovieRenderDrawScene.IPlacedSample["mode"],
  AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits
> = {
  viewer: {
    // Each extra instant costs a placement plus a collection; the work limits
    // follow the collision measurements above, at about a third of its share.
    placements: 4,
    depth: 6,
    comparisons: 300,
    posedVertices: 1_000,
    surfaceTriangles: 2_000,
    parts: 400,
  },
  capture: {
    ...SETTLED_COLLISION_LIMITS,
    placements: null,
    depth: 2,
  },
  delivery: {
    ...SETTLED_COLLISION_LIMITS,
    placements: null,
    depth: 2,
  },
};
