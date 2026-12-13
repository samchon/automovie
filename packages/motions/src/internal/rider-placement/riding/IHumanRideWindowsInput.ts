import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import type { IPlaceRideFeetRideFoot } from "./IPlaceRideFeetRideFoot";
import type { IHumanRideWindowsResting } from "./IHumanRideWindowsResting";

/**
 * What the ride's windows read.
 */
export interface IHumanRideWindowsInput {
  /**
   * The support's subject.
   */
  on: string;

  /**
   * The actual seat affordance on that support, when named by the ride.
   */
  seat?: string;

  /**
   * The ride's own length, seconds.
   */
  end: number;

  /**
   * The windows a held prop keeps.
   */
  kept: readonly IAutoMovieMotionHumanContactWindow[];

  /**
   * The feet resting on the support.
   */
  resting: readonly IHumanRideWindowsResting[];

  /**
   * The feet the ride places on their rests.
   */
  placed: readonly Pick<IPlaceRideFeetRideFoot, "side" | "id">[];

  /** Hands on named handles after acquiring them. */
  hands?: Partial<Record<AutoMovieHumanSide, string>> | undefined;

  /**
   * The seconds a placed foot takes to its rest.
   */
  take: number;

  /**
   * The seat's lift and settle off the saddle, seconds, if it leaves it.
   */
  offSeat?: readonly [number, number];

  /**
   * Whether the rider posts to a trot.
   */
  rising: boolean;
}
