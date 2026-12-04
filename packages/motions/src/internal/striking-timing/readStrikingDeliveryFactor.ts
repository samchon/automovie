import type { IAutoMovieMotionHumanSkill } from "@automovie/interface";
import { HumanSkill } from "../../skill/internal/HumanSkill";

/** Read the skill factor for the authored delivery interval. */
export function readStrikingDeliveryFactor(skill: IAutoMovieMotionHumanSkill): number {
  return HumanSkill.quantity(skill, "speed", 1.06, 1);
}
