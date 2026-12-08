import type {
  IAutoMovieMotionHumanVariation,
  IAutoMovieProficiency,
} from "@automovie/interface";

import { HUMAN_VARIATION_DRAW_NORMAL } from "./HUMAN_VARIATION_DRAW_NORMAL";
import { HUMAN_VARIATION_DRAW_TRUNCATE } from "./HUMAN_VARIATION_DRAW_TRUNCATE";
import { humanVariationDrawQuantity } from "./humanVariationDrawQuantity";
import { humanVariationWidest } from "./humanVariationWidest";

/**
 * Draw a bounded one-component variation in the spread's unit.
 *
 * The standard deviation is the spread at the source's skill times its
 * `variation` and `scale`. It shrinks by the one factor that fits the widest
 * source's (`humanVariationWidest`) `TRUNCATE` spreads in the bound, so every
 * performer narrows alike and a skilled one stays narrower by the spread's
 * ratio. With no positive spread or room, return zero without reading the
 * series.
 */
export function humanVariationDrawScalar(
  source: IAutoMovieMotionHumanVariation.ISource,
  key: string,
  axis: IAutoMovieProficiency.Axis,
  spread: readonly [number, number],
  scale: number,
  bound: number,
): number {
  const sigma: number =
    source.variation * scale * humanVariationDrawQuantity(source, axis, spread);
  if (sigma <= 0 || bound <= 0) return 0;
  const widest: number =
    scale *
    humanVariationDrawQuantity(humanVariationWidest(source), axis, spread);
  return (
    Math.min(1, bound / (HUMAN_VARIATION_DRAW_TRUNCATE * widest)) *
    sigma *
    HUMAN_VARIATION_DRAW_NORMAL(source.series(key))[0]!
  );
}
