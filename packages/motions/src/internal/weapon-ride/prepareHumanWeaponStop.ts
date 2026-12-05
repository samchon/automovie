import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionWeaponContact,
} from "@automovie/interface";

import type { IHumanWeaponRide } from "./IHumanWeaponRide";
import type { IHumanWeaponStop } from "./IHumanWeaponStop";
import { humanWeaponFirst } from "../weapon-contact/humanWeaponFirst";

/**
 * A strike's committed stop and the stopped limb's ride on the body it met
 * (`HumanWeaponRide`): the performance commits the first contact the weapon made
 * (`IAutoMovieMotionHumanActionPlan.stop`), and the ride is solved on it; on a
 * strike that met nothing, a posture is shown as the strike's own trajectory
 * gives it.
 * Parameter ride: Solves the ride on a committed contact, from the strike's
 * prepared geometry.
 * Returns: The stage of the contacts the performance resolved, the first of which
 * is the stop, which gives the stop and its ride.
 */
export function prepareHumanWeaponStop(
  ride: (met: IAutoMovieMotionWeaponContact) => IHumanWeaponRide,
): (found: readonly IAutoMovieMotionWeaponContact[]) => IHumanWeaponStop {
  return (
    found: readonly IAutoMovieMotionWeaponContact[],
  ): IHumanWeaponStop => {
    const met: IAutoMovieMotionWeaponContact | null = humanWeaponFirst(found);
    return met === null
      ? {
          met: null,
          time: null,
          carry:
            () =>
            (
              posture: IAutoMovieMotionHumanPosture,
            ): IAutoMovieMotionHumanPosture =>
              posture,
        }
      : { met, time: met.time, carry: ride(met).carry };
  };
}
