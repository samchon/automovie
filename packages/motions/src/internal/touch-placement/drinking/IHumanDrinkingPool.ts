import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanDrinkingSwivelRanged } from "./IHumanDrinkingSwivelRanged";
import type { prepareHumanDrinkingArmRead } from "./prepareHumanDrinkingArmRead";

/**
 * One search's shared preparation.
 */
export interface IHumanDrinkingPool {
  /**
   * The fitted-arm reader of the fixed body and hand
   * (`prepareHumanDrinkingArmRead`); every call still fits
   * its own goal.
   */
  read: ReturnType<typeof prepareHumanDrinkingArmRead>;

  /**
   * The drinking range's swivel bound on the fixed posture
   * (`humanDrinkingSwivelBounded`).
   */
  bounds: (
    point: IAutoMovieVector3,
    hint: IAutoMovieVector3,
  ) => IAutoMovieVector3;

  /**
   * Whether a wrist's place, world metres, leaves any reaching elbow inside
   * the drinking range on the fixed posture
   * (`IHumanDrinkingSwivelRanged.admits`), the screen a
   * candidate passes before its fit.
   */
  admits: IHumanDrinkingSwivelRanged["admits"];

  /**
   * How many sides of the vessel's rim the search tries, 1 for a vessel whose
   * side is fixed.
   */
  sides: number;

  /**
   * The turn either way of head on the facings are tried within, degrees
   * (`humanTouchUprightFacings`).
   */
  span: number;
}
