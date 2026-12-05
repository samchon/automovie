import type { IAutoMovieMotionHumanSkill } from "@automovie/interface";
import { quantity as humanSkillQuantity } from "./human-skill/quantity";

/** Read the skill factor for the authored delivery interval. */
export function readStrikingDeliveryFactor(skill: IAutoMovieMotionHumanSkill): number {
  return humanSkillQuantity(skill, "speed", 1.06, 1);
}
