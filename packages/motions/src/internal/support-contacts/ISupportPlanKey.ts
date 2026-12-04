import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { ISupportContactPlaced } from "../../internal/support-contacts/ISupportContactPlaced";
import { type ISupportTrajectoryLeg } from "../locomotion/ISupportTrajectoryLeg";
import type { SupportContactPlace } from "../../internal/support-contacts/SupportContactPlace";

/*
 * The support sequence's plan from its solved keys: the contact windows, the
 * overlay channels, the carried interval between every two keys, a staged
 * trajectory's foot writers, the balance request and the prepared playback.
 * `support.plan` solves the keys; this module owns everything after them.
 */

/*
 * A key posture of the plan.
 */
export interface ISupportPlanKey {
  /*
   * The posture, by joint angles alone.
   */
  posture: IAutoMovieMotionHumanPosture;

  /*
   * When it is reached, seconds since the action's start.
   */
  time: number;

  /*
   * Its event's name.
   */
  name: string;

  /*
   * The contacts it rests on.
   */
  contacts: readonly ISupportContactPlaced[];

  /*
   * The contact positions used to form this key's goals.
   */
  place: SupportContactPlace;

  /*
   * The waypoint stretches of the feet that step over the interval before it.
   */
  legs: readonly ISupportTrajectoryLeg[];
}
