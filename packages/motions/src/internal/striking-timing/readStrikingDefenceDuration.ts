import type { IAutoMovieMotionHumanSkill } from "@automovie/interface";
import { quantity as humanSkillQuantity } from "./human-skill/quantity";

/** Read the staged defence movement duration at the occurrence's skill. */
export function readStrikingDefenceDuration(skill: IAutoMovieMotionHumanSkill): number {
  return humanSkillQuantity(skill, "speed", 0.3, 0.2);
}
