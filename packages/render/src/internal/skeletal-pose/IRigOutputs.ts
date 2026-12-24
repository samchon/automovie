import type { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";

/** What writes the morph targets and the other outputs of a model for the poses of its rig. */
export interface IRigOutputs {
  /**
   * Numbers of the channels that something of the model is known to show. What only a sink
   * without a list of its names gets is not among them.
   */
  readonly shown: ReadonlySet<number>;

  /** Give the morph targets that nothing of the rig moves the weight 0. */
  readonly rest: () => void;

  /** Write one pose. */
  readonly write: (posed: AutoMovieGeometryRigPoseOperations.IPosedRig) => void;

  /**
   * Call a function while the morph targets have the weights of a pose, and give them back what
   * is drawn. External sinks hear nothing of it.
   */
  readonly during: <T>(posed: AutoMovieGeometryRigPoseOperations.IPosedRig, run: () => T) => T;
}
