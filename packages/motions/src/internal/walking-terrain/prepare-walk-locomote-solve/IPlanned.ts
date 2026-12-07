import type { IWalkLocomoteSwingsSwing } from "../IWalkLocomoteSwingsSwing";
import type { ISwing } from "./ISwing";
import type { Ranged } from "./Ranged";

/**
 * A swing before its lift is solved.
 */
export interface IPlanned extends Omit<ISwing, "lift" | "fades"> {
  /**
   * The swing.
   */
  swing: IWalkLocomoteSwingsSwing;

  /**
   * Its leg's ranges.
   */
  ranged: Ranged;
}
