import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";

import { HUMAN_ATTRIBUTE_EFFECTS } from "../ensemble/HUMAN_ATTRIBUTE_EFFECTS";
import { prepareEffect as humanAttributePrepareEffect } from "../ensemble/human-attribute/prepareEffect";

/*
 * The factor a member's fatigue puts on a walk's speed
 * (`HUMAN_ATTRIBUTE_EFFECTS.fatigue.pace`, fresh when absent): 1 for a
 * cadenced gait, which keeps its count, so only a gait that draws its own
 * tempo slows.
 * Parameter context: The walk's context.
 * Parameter gait: The gait.
 * Returns: The factor.
 */
export function walkClockWeary(
  context: IAutoMovieMotionHumanActionContext,
  gait: IAutoMovieMotionHumanWalkGait,
): number {
  return gait.called === true
    ? 1
    : humanAttributePrepareEffect(HUMAN_ATTRIBUTE_EFFECTS.fatigue.pace)(
        context.attributes?.fatigue,
        0,
      );
}
