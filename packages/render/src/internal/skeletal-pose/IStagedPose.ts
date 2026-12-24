import type {
  IAutoMoviePose,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

/** A pose of a staged body in the form that the skin of a skeleton reads. */
export interface IStagedPose {
  /** Clinical angles of the joints, and turn and slide of the helpers. It has no root. */
  readonly pose: IAutoMoviePose;

  /** Every bone in the axes of the model, in the order of its rest bones. */
  readonly bones: readonly IAutoMovieResolvedBone[];
}
