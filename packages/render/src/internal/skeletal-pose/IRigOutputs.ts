import type { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** What writes the morph targets and the other outputs of a model for the poses of its rig. */
export interface IRigOutputs {
  /**
   * Numbers of the channels that something of the model is known to show. What only a sink
   * without a list of its names gets is not among them.
   */
  readonly shown: ReadonlySet<number>;

  /** Give the morph targets that nothing of the rig moves the weight 0. */
  readonly rest: () => void;

  /** Whether something of the model is drawn otherwise under another free fall. */
  readonly falls: boolean;

  /** Write one pose, under the free fall that `IDrivenNumber.write` takes. */
  readonly write: (
    posed: AutoMovieGeometryRigPoseOperations.IPosedRig,
    gravity?: IAutoMovieVector3,
  ) => void;
}
