import type { IAutoMovieMotionHumanSkill } from "@automovie/interface";
import { STRIKING_SKILL_TIMING } from "./STRIKING_SKILL_TIMING";
import { readStrikingDeliveryFactor } from "./readStrikingDeliveryFactor";

/** Prepare a duration reader from the paths to the authored target. */
export function prepareLoneStrikeDelivery(
  skill: IAutoMovieMotionHumanSkill,
): (path: number, cross: number) => number {
  const factor: number = readStrikingDeliveryFactor(skill);
  return (path: number, cross: number): number => {
    const ratio: number = cross > 1e-9 ? path / cross : 1;
    return STRIKING_SKILL_TIMING.CROSS_DELIVERY * ratio * factor;
  };
}
