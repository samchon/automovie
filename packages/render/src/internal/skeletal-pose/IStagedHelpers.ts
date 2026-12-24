import type { IAutoMoviePose } from "@automovie/interface";

/** The helpers of a skeleton that are no link of the rig of its body, such as a lid or the tongue. */
export interface IStagedHelpers {
  /** Their ids. */
  readonly loose: ReadonlySet<string>;

  /** Ids of the channels that move one of them. */
  readonly channels: ReadonlySet<string>;

  /** Numbers of the coordinates that one of them moves with. */
  readonly coordinates: ReadonlySet<number>;

  /** Add them to the pose of the bones and of the helpers that are links. */
  readonly complete: (
    pose: IAutoMoviePose,
    values: Float64Array,
  ) => IAutoMoviePose;
}
