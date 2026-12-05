import type { IAutoMovieMotionHumanSkill } from "@automovie/interface";
import { quantity as humanSkillQuantity } from "./human-skill/quantity";

/** Read the skill factor shared by staged chamber and recovery durations. */
export function readStrikingRecoveryFactor(skill: IAutoMovieMotionHumanSkill): number {
  return humanSkillQuantity(skill, "recovery", 1.4, 1);
}
