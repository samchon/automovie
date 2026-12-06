import type {
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionHumanVariation,
  IAutoMovieRandom,
} from "@automovie/interface";

import { HUMAN_VARIATION_DRAW_NORMAL } from "./HUMAN_VARIATION_DRAW_NORMAL";
import { prepareHumanReactionSeconds } from "./prepareHumanReactionSeconds";

/**
 * Prepare a positive reaction time in seconds from one stream.
 *
 * The reader takes the first component at repeat zero.
 */
export function prepareHumanReactionDraw(
  skill: IAutoMovieMotionHumanSkill,
  range: IAutoMovieMotionHumanVariation.IRange,
): (random: IAutoMovieRandom) => number {
  const duration: (z: number) => number = prepareHumanReactionSeconds(
    skill,
    range,
  );
  return (random: IAutoMovieRandom): number =>
    duration(HUMAN_VARIATION_DRAW_NORMAL({ random, index: 0 })[0]!);
}
