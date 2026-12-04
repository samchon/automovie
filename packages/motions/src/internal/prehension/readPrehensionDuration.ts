import type { IAutoMovieMotionHumanSkill, IAutoMovieRandom } from "@automovie/interface";
import { prepareHumanTimingAimed } from "../authored-motion-timing/prepareHumanTimingAimed";
import { HumanSkill } from "../../skill/internal/HumanSkill";

/*
 * A reach-to-grasp transport time, seconds, with the performer's timing
 * variability.
 * Parameter skill: The performer's skill.
 * Parameter random: The action's draw stream for the duration.
 * Parameter distance: Wrist travel, metres.
 * Parameter width: Grasped width, metres; 0 for a touch.
 * Returns: Seconds; positive.
 */
export function readPrehensionDuration(
  skill: IAutoMovieMotionHumanSkill,
  random: IAutoMovieRandom,
  distance: number,
  width: number,
): number {
  return HumanSkill.prepareJitter(skill)(
    random,
    prepareHumanTimingAimed(width)(distance),
  );
}
