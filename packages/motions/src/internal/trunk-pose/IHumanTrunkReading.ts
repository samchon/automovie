import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";

import type { IHumanTrunkSurface } from "./IHumanTrunkSurface";

/**
 * One posture's trunk, solved once: the requested regions' surfaces and the
 * placed midline colliders rays are cast against.
 */
export interface IHumanTrunkReading {
  /**
   * The requested regions, in the order of `surfaces`.
   */
  regions: readonly AutoMovieHumanoidRegion[];

  /**
   * Each requested region's world point and unit outward normal.
   */
  surfaces: readonly IHumanTrunkSurface[];

  /**
   * The midline colliders (hips to jaw, none with a side) placed on the
   * posture; empty when the reading casts no rays.
   */
  colliders: readonly IAutoMovieMotionHumanColliders.IPlaced[];

  /**
   * How far a ray is cast before it misses, metres: two statures.
   */
  reach: number;
}
