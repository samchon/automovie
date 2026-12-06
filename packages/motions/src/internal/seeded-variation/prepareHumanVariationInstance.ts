import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { HUMAN_VARIATION_DRAW_NORMAL } from "./HUMAN_VARIATION_DRAW_NORMAL";

/**
 * The instance's draw of a quantity: a truncated standard normal keyed by the
 * film's seed, the performer, the action, its instance, the key and the index
 * (a repeat, or a submovement).
 */
export function prepareHumanVariationInstance(
  context: IAutoMovieMotionHumanActionContext,
  key: string,
): (index: number) => number {
  return (index: number): number =>
    HUMAN_VARIATION_DRAW_NORMAL({
      random: context.random(`variation/${key}/${index}`),
      index: 0,
    })[0]!;
}
