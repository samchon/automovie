import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A support-relative response integrated before the ride fits its hands and
 * feet.
 */
export interface IPrepared {
  /**
   * Local seconds where the stirrups support the raised rider without the seat.
   */
  offSeat?: readonly [number, number];
  /**
   * Pose the pelvis and upper body relative to the saddle and keep the limb
   * demands for the ride to fit.
   */
  at(
    t: number,
    posture: IAutoMovieMotionHumanPosture,
    carrier: IAutoMovieRigidTransform,
    seatDrift: IAutoMovieVector3,
    up: IAutoMovieVector3,
  ): IAutoMovieMotionHumanPosture;
}
