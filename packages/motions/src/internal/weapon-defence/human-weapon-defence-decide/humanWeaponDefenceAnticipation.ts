import type { IAutoMovieMotionHumanSkill } from "@automovie/interface";
import {
  quantity as humanSkillQuantity,
} from "../../striking-timing/human-skill/quantity";

/**
 * The anticipation lead band, seconds: how much earlier than a pure reaction
 * a defender can start by reading the attacker's preparation. Provisional 0
 * to 0.03 s for a novice and 0.08 to 0.15 s for an elite on the
 * `anticipation` axis, after the expert advantage of occlusion and
 * video-response studies (Mori, Ohtani and Imanaka 2002, Hum Mov Sci 21:213);
 * no study located measures the lead in live striking.
 */
export function humanWeaponDefenceAnticipation(
  skill: IAutoMovieMotionHumanSkill,
): readonly [number, number] {
  return [
    humanSkillQuantity(skill, "anticipation", 0, 0.08),
    humanSkillQuantity(skill, "anticipation", 0.03, 0.15),
  ];
}
