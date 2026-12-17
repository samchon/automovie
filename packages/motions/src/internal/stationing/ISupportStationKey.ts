import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { ISupportContactPlaced } from "../support-contacts/ISupportContactPlaced";

/**
 * One end of a stationary support interval: its second and its posture.
 */
export interface ISupportStationKey {
  /** The key's second on the action clock. */
  time: number;

  /** The key's posture. */
  posture: IAutoMovieMotionHumanPosture;

  /** All laid contacts at this key, including those that end or begin here. */
  contacts?: readonly ISupportContactPlaced[];
}
