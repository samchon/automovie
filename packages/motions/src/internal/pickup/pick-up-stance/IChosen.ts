import type { IRaise as IPickUpLiftRaise } from "../pick-up-lift/IRaise";
import type { IStance as IPickUpPostureStance } from "../pick-up-posture/IStance";
import type { ISearched as IPickUpSearchSearched } from "../pick-up-search/ISearched";

/**
 * The body a pick up acts from.
 */
export interface IChosen {
  /**
   * The grasp chosen from the stance.
   */
  found: IPickUpSearchSearched;

  /**
   * The stance the body lowered, turned or stepped into; null where it
   * reached from the entry.
   */
  lowered: IPickUpPostureStance | null;

  /**
   * How the body carries the lift; `pickUpLift.ARM` where the arm alone does,
   * or where nothing does and the plan's hand is left to the lift's
   * judgement.
   */
  raise: IPickUpLiftRaise;
}
