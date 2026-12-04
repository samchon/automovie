import type { IAutoMovieMotionHumanSkill } from "@automovie/interface";
import { HumanSkill } from "../../skill/internal/HumanSkill";
import { STRIKING_SKILL_TIMING } from "./STRIKING_SKILL_TIMING";

/** Read the staged hand-speed band at the occurrence's skill. */
export function readStrikingHandSpeed(skill: IAutoMovieMotionHumanSkill): number {
  return HumanSkill.quantity(
    skill,
    "speed",
    STRIKING_SKILL_TIMING.PUNCH_PEAK_SPEED[0],
    STRIKING_SKILL_TIMING.PUNCH_PEAK_SPEED[1],
  );
}
