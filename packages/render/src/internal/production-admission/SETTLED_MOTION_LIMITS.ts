import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import { SETTLED_COLLISION_LIMITS } from "./SETTLED_COLLISION_LIMITS";

/**
 * Motion work of a film, without a count. The viewer stops by its clock.
 *
 * A pair whose parts are apart at both ends of a span is divided until it is
 * proven clear or found to meet. Halving never proves a pair that touches at an
 * end, so its span is only halved twice, which looks at the frame interval in
 * quarters, and what is left is reported as not checked.
 */
export const SETTLED_MOTION_LIMITS: AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits =
  { ...SETTLED_COLLISION_LIMITS, placements: null, depth: 2 };
