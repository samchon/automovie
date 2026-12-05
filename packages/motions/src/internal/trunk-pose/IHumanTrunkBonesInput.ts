import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * What one forward-kinematics pass over a posture's trunk solves.
 */
export interface IHumanTrunkBonesInput {
  /**
   * The body with topology indexed from its same, unchanged skeleton.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The posture; its root and set joints only, its limb goals ignored.
   */
  posture: IAutoMovieMotionHumanPosture;

  /**
   * The bones to solve, in the order the result lists them.
   */
  bones: readonly AutoMovieHumanoidBone[];
}
