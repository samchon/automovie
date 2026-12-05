import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import type { ISupportContactPlaced } from "./ISupportContactPlaced";

/**
 * A stance with its contacts placed.
 */
export interface ISupportContactStance
  extends IAutoMovieMotionHumanSupport.IStance {
  /**
   * The placed contacts.
   */
  contacts: readonly ISupportContactPlaced[];
}
