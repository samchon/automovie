import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * A built ride.
 */
export interface IHumanWeaponRide {
  /**
   * A posture with one limb's goal carried by the met segment.
   * Parameter limb: The stopped limb.
   * Returns: The reader, at the law's posture and its film time, of the posture,
   * unchanged until two steps past the stop.
   */
  carry: (
    limb: AutoMovieHumanLimb,
  ) => (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieMotionHumanPosture;
}
