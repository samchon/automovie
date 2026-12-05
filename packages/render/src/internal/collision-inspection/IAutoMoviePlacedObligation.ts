import type { ICheckedPlacedObligation } from "./ICheckedPlacedObligation";
import type { IUncoveredPlacedObligation } from "./IUncoveredPlacedObligation";

/**
 * The outcome of one placed obligation: measured with its violations and
 * witness, or unavailable with the coverage reason.
 */
export type IAutoMoviePlacedObligation =
  | ICheckedPlacedObligation
  | IUncoveredPlacedObligation;
