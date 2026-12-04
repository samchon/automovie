import type { IAutoMovieMotionHumanSkill } from "@automovie/interface";
import { HumanSkill } from "../../skill/internal/HumanSkill";

/** Read the authored timing offset within the delivery phase. */
export function readStrikingTimingLag(skill: IAutoMovieMotionHumanSkill): number {
  return HumanSkill.quantity(skill, "sequencing", 0.03, 0.12);
}
