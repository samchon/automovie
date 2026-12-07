import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { ISupportContactPlaced } from "./ISupportContactPlaced";
import type { SupportFloorLaid } from "./SupportFloorLaid";

/**
 * A support sequence's own instantaneous floor targets.
 */
export interface IFloor {
  /**
   * The contacts the entry already holds.
   */
  inherited: readonly ISupportContactPlaced[];

  /**
   * Where the entry lays them.
   */
  laid: SupportFloorLaid;

  /**
   * The floor places with a key's newly held contacts laid on it.
   */
  record(
    laid: SupportFloorLaid,
    posture: IAutoMovieMotionHumanPosture,
    contacts: readonly ISupportContactPlaced[],
  ): SupportFloorLaid;
}
