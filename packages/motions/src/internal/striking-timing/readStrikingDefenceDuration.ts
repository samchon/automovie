import type { IAutoMovieMotionHumanSkill } from "@automovie/interface";
import { HumanSkill } from "../../skill/internal/HumanSkill";

/** Read the staged defence movement duration at the occurrence's skill. */
export function readStrikingDefenceDuration(skill: IAutoMovieMotionHumanSkill): number {
  return HumanSkill.quantity(skill, "speed", 0.3, 0.2);
}
