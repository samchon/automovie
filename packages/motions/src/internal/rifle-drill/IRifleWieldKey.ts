import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** One keyed rifle butt pose on the drill's action clock. */
export interface IRifleWieldKey<Instant extends string> {
  /** The instant at which the rifle reaches the pose. */
  time: Instant | "end";

  /** The right-handed rifle butt pose in the aimed shoulder frame. */
  pose: IAutoMovieRigidTransform;
}
