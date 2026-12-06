import type { IAutoMovieRigidTransform, IAutoMoviePhysicalSegment } from "@automovie/interface";

/**
 * A segment's colliders in its pose.
 */
export interface IColliders {
  /** The segment's world frame. */
  pose: IAutoMovieRigidTransform;

  /** The colliders. */
  shapes: IAutoMoviePhysicalSegment["shapes"];
}
