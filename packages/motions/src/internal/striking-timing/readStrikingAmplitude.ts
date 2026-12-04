import type { IAutoMovieMotionHumanSkill } from "@automovie/interface";
import { HumanSkill } from "../../skill/internal/HumanSkill";

/** Read the share of the available movement range at the occurrence's skill. */
export function readStrikingAmplitude(skill: IAutoMovieMotionHumanSkill): number {
  return HumanSkill.quantity(skill, "power", 0.6, 1);
}
