import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";

import { normal as humanSkillNormal } from "../../striking-timing/human-skill/normal";
import { quantity as humanSkillQuantity } from "../../striking-timing/human-skill/quantity";

/*
 * Companions of walkClock.
 */

/**
 * Each step's own draw of its time, by the step's index.
 */
export function prepareUnevenness(
  context: Pick<IAutoMovieMotionHumanActionContext, "random" | "skill">,
  gait: Pick<IAutoMovieMotionHumanWalkGait, "unevenness">,
): (index: number) => number {
  const spread: number =
    Math.SQRT2 *
    humanSkillQuantity(context.skill, "timing", 0.03, 0.01) *
    (gait.unevenness ?? 1);
  const draws: ReturnType<IAutoMovieMotionHumanActionContext["random"]> =
    context.random("stride");
  return (index: number): number =>
    spread * humanSkillNormal(draws, 2 * index);
}
