import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, AutoMovieHumanoidBone, IAutoMovieJointPose } from "@automovie/interface";

/*
 * What a free-leg curve builds its fits from.
 */
export interface IHumanFreeCurveFitScope {
  /*
   * The curve's canonical body.
   */
  body: IAutoMovieMotionHumanBody;

  /*
   * The curve's authoring at a phase in [0,1].
   * Parameter share: The phase.
   * Returns: The authored posture.
   */
  at: (share: number) => IAutoMovieMotionHumanPosture;

  /*
   * The velocity-continuation angular resolution, degrees.
   */
  tolerance: number;

  /*
   * The ROM tolerance, radians.
   */
  radians: number;

  /*
   * Each bone's prepared ROM overshoot scorer.
   */
  legality: ReadonlyMap<
    AutoMovieHumanoidBone,
    (joint: IAutoMovieJointPose) => number
  >;
}
