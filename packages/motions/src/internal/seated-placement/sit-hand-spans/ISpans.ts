import type { TrajectoryHumanLegsSeeded } from "../../rider-placement/mount-transfers/TrajectoryHumanLegsSeeded";

import type { IHand as ISitHandSpansHand } from "./IHand";

/**
 * The legs' stamp, and each hand's span and its progress along it.
 */
export interface ISpans {
  /**
   * A posture's leg goals stamped with the legs' trajectory there.
   */
  legs: TrajectoryHumanLegsSeeded;

  /**
   * The left hand.
   */
  left: ISitHandSpansHand;

  /**
   * The right hand.
   */
  right: ISitHandSpansHand;
}
