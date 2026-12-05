import type { IAutoMovieMotionHumanSkill } from "@automovie/interface";
import { quantity as humanSkillQuantity } from "./human-skill/quantity";

/** Read the authored timing offset within the delivery phase. */
export function readStrikingTimingLag(skill: IAutoMovieMotionHumanSkill): number {
  return humanSkillQuantity(skill, "sequencing", 0.03, 0.12);
}
