import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { ISupportContactPlaced } from "./ISupportContactPlaced";

/**
 * A support key's immutable authored posture and contact order.
 */
export interface IKey {
  /**
   * The key's joint-space posture, world metres and clinical degrees.
   */
  posture: IAutoMovieMotionHumanPosture;

  /**
   * The ordered contacts that choose the interval's first common pin.
   */
  contacts: readonly ISupportContactPlaced[];

  /**
   * When the key is reached, seconds since the action's start.
   */
  time: number;
}
