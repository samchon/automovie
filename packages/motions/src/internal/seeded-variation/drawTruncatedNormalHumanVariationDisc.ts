import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { HUMAN_VARIATION_DISC_UNIFORMS } from "./HUMAN_VARIATION_DISC_UNIFORMS";
import { HUMAN_VARIATION_DRAW_TRUNCATE } from "./HUMAN_VARIATION_DRAW_TRUNCATE";

/**
 * Draw a circularly truncated bivariate normal.
 *
 * The output uses standard deviations as its unit. The radius is bounded by
 * `HUMAN_VARIATION_DRAW_TRUNCATE`.
 */
export function drawTruncatedNormalHumanVariationDisc(
  draws: IAutoMovieMotionHumanActionContext.ISeries,
): [number, number] {
  const [u, v] = HUMAN_VARIATION_DISC_UNIFORMS(draws) as [number, number];
  const cut: number = 1 - Math.exp(-(HUMAN_VARIATION_DRAW_TRUNCATE ** 2) / 2);
  const radius: number = Math.sqrt(-2 * Math.log(1 - u * cut));
  return [
    radius * Math.cos(2 * Math.PI * v),
    radius * Math.sin(2 * Math.PI * v),
  ];
}
