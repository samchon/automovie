import type { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type { IAutoMovieSkinRig } from "@automovie/interface";

import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";

/** Writes poses onto one drawn model, whose rig can be replaced by that of another shape. */
export interface IRebindableApplyPose {
  /** Apply a pose. */
  readonly apply: IAutoMovieRenderModelInstance["applyPose"];

  /**
   * Take the rig of an edited shape. It has the links and coordinates of the one before, in the
   * same order, and what was prepared of the scene stays.
   */
  readonly rebind: (
    rig: IAutoMovieSkinRig,
    poser: AutoMovieGeometryRigPoseOperations.IPreparedRigPoser,
  ) => void;
}
