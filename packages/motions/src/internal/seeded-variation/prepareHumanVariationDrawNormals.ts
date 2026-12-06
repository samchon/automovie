import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { HUMAN_VARIATION_DRAW_TAIL } from "./HUMAN_VARIATION_DRAW_TAIL";
import { readHumanNormalQuantile } from "./normal-quantile/readHumanNormalQuantile";
import { prepareHumanVariationDrawUniforms } from "./prepareHumanVariationDrawUniforms";

/**
 * The truncated standard normal values of one repeat of a slot.
 * Parameter count: The slot's number of components, 1 to 3.
 * Returns: The reader, from the slot's stream and the repeat's index, of one
 * value in [-`TRUNCATE`, `TRUNCATE`] per component.
 */
export function prepareHumanVariationDrawNormals(
  count: 1 | 2 | 3,
): (draws: IAutoMovieMotionHumanActionContext.ISeries) => number[] {
  const uniforms: ReturnType<typeof prepareHumanVariationDrawUniforms> =
    prepareHumanVariationDrawUniforms(count);
  return (draws: IAutoMovieMotionHumanActionContext.ISeries): number[] =>
    uniforms(draws).map((u: number): number =>
      readHumanNormalQuantile(
        HUMAN_VARIATION_DRAW_TAIL + u * (1 - 2 * HUMAN_VARIATION_DRAW_TAIL),
      ),
    );
}
