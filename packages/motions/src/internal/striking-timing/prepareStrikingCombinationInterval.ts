import type { IAutoMovieMotionHumanSkill } from "@automovie/interface";
import { STRIKING_SKILL_TIMING } from "./STRIKING_SKILL_TIMING";
import { readStrikingDeliveryFactor } from "./readStrikingDeliveryFactor";

/** Prepare the interval between successive staged contacts. */
export function prepareStrikingCombinationInterval(
  skill: IAutoMovieMotionHumanSkill,
): (same: boolean) => number {
  const factor: number = readStrikingDeliveryFactor(skill);
  return (same: boolean): number =>
    (same ? STRIKING_SKILL_TIMING.SAME_HAND_INTERVAL : STRIKING_SKILL_TIMING.ALTERNATING_INTERVAL) * factor;
}
