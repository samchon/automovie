import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * Fixed stance, planted limbs and geometric demand shared by repetitions of
 * one crouch.
 */
export interface IHumanTrunkPoseShape {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * Optional centre-of-mass correction around the given hip displacement.
   */
  balance?: IAutoMovieMotionHumanBalance;

  /**
   * A standing posture of the action, the one the balance is solved on.
   */
  standing: IAutoMovieMotionHumanPosture;

  /**
   * How far the hips sink at the lowest, metres; not negative.
   *
   * @minimum 0
   */
  depth: number;

  /**
   * Backward hip travel at the lowest, metres. Negative moves forward.
   */
  back?: number;

  /**
   * The trunk's forward inclination at the lowest, degrees, shared between
   * the pelvis and the spine by `sunk`; not negative.
   *
   * @minimum 0
   */
  pitch: number;

  /**
   * The legs the crouch plants where `standing` puts their feet; both when
   * absent. A leg left out is the caller's to place.
   */
  legs?: readonly AutoMovieHumanSide[];
}
