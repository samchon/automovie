import type { IWalkLocomoteSwingsSwing } from "../IWalkLocomoteSwingsSwing";
import type { Ranged } from "./Ranged";
import type { ISwing } from "./ISwing";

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
