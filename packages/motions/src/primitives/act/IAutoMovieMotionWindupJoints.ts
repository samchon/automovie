import type { IAutoMovieMotionJointWay } from "./IAutoMovieMotionJointWay";

/** Each joint that carries the act has a movement of its own, as in a person or an animal. */
export interface IAutoMovieMotionWindupJoints {
  /** The variant. */
  readonly type: "joints";

  /**
   * The joints.
   *
   * @minItems 1
   */
  readonly joints: readonly [IAutoMovieMotionJointWay, ...IAutoMovieMotionJointWay[]];
}
