import type { IPrepareSupportHeldFramesHeld } from "../locomotion/IPrepareSupportHeldFramesHeld";
import type { IGoal } from "./IGoal";

/**
 * A held limb's goal and its writing.
 */
export interface IHeldGoal {
  written: IPrepareSupportHeldFramesHeld["limb"]["written"];
  goal: IGoal;
}
