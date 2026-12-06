import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * What a knee crouch reads its legs from (`kneeLegs`).
 */
export interface IHumanTrunkPoseKneeScope {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The standing heading, degrees.
   */
  yaw: number;

  /**
   * The heel lift about the toes' joint, degrees; zero for flat heels.
   */
  heel: number;

  /**
   * The crouching ankle's dorsiflexion, degrees.
   */
  dorsiflexion: number;

  /**
   * The shank's tilt at the lowest pose, degrees.
   */
  shankTilt: number;

  /**
   * The thigh's tilt at the lowest pose, degrees.
   */
  thighTilt: number;

  /**
   * The standing posture.
   */
  standing: IAutoMovieMotionHumanPosture;
}
