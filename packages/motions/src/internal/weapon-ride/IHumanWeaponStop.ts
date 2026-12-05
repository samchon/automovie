import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionWeaponContact,
} from "@automovie/interface";

/**
 * A strike's stop and ride.
 */
export interface IHumanWeaponStop {
  /**
   * The contact the performance committed, or null when the weapon met nothing.
   */
  met: IAutoMovieMotionWeaponContact | null;

  /**
   * The stop's film time, seconds, or null when the weapon met nothing.
   */
  time: number | null;

  /**
   * A posture carried by the ride, or as given when the weapon met nothing.
   * Parameter limb: The stopped limb.
   * Returns: The reader, at the strike's posture and the film time, of the
   * posture.
   */
  carry: (
    limb: AutoMovieHumanLimb,
  ) => (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieMotionHumanPosture;
}
