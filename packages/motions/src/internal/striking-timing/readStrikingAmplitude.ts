import type { IAutoMovieMotionHumanSkill } from "@automovie/interface";
import { quantity as humanSkillQuantity } from "./human-skill/quantity";

/** Read the share of the available movement range at the occurrence's skill. */
export function readStrikingAmplitude(skill: IAutoMovieMotionHumanSkill): number {
  return humanSkillQuantity(skill, "power", 0.6, 1);
}
