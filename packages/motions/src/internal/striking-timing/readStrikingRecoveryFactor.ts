import type { IAutoMovieMotionHumanSkill } from "@automovie/interface";
import { HumanSkill } from "../../skill/internal/HumanSkill";

/** Read the skill factor shared by staged chamber and recovery durations. */
export function readStrikingRecoveryFactor(skill: IAutoMovieMotionHumanSkill): number {
  return HumanSkill.quantity(skill, "recovery", 1.4, 1);
}
