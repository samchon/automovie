import type { IAutoMovieMotionHumanSkill } from "@automovie/interface";
import { STRIKING_SKILL_TIMING } from "./STRIKING_SKILL_TIMING";
import { quantity as humanSkillQuantity } from "./human-skill/quantity";

/** Read the staged hand-speed band at the occurrence's skill. */
export function readStrikingHandSpeed(skill: IAutoMovieMotionHumanSkill): number {
  return humanSkillQuantity(
    skill,
    "speed",
    STRIKING_SKILL_TIMING.PUNCH_PEAK_SPEED[0],
    STRIKING_SKILL_TIMING.PUNCH_PEAK_SPEED[1],
  );
}
