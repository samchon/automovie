import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * What a free-leg curve builds its fits from.
 */
export interface IHumanFreeCurveFitScope {
  /**
   * The curve's canonical body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The curve's authoring at a phase in [0,1].
   * Parameter ratio: The phase.
   * Returns: The authored posture.
   */
  at: (ratio: number) => IAutoMovieMotionHumanPosture;

  /**
   * The velocity-continuation angular resolution, degrees.
   */
  tolerance: number;

  /**
   * The ROM tolerance, radians.
   */
  radians: number;

  /**
   * Each bone's prepared ROM overshoot scorer.
   */
  legality: readonly (((joint: IAutoMovieJointPose) => number) | undefined)[];
}
