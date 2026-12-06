import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IHumanRideHandsHandle } from "../IHumanRideHandsHandle";

/**
 * A hand that holds: its side, whether it is the left and its handle.
 */
export interface IHeld {
  side: AutoMovieHumanSide;
  left: boolean;
  handle: IHumanRideHandsHandle;
}
