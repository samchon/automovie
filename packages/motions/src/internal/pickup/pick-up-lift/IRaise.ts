import type { ITrunk as IPickUpLiftTrunk } from "./ITrunk";

/**
 * How the body carries a lift past the arm.
 */
export interface IRaise {
  /**
   * The trunk's inclination at `lifted`, as the bend law solves it on the
   * stance's bottom posture; null when the trunk is not used.
   */
  trunk: IPickUpLiftTrunk | null;

  /**
   * The share of the way down the stance holds at `lifted`, 0 to 1: 1 where
   * it does not straighten.
   *
   * @minimum 0
   * @maximum 1
   */
  share: number;
}
