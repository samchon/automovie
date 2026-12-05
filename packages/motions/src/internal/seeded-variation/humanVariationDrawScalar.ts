import type {
  IAutoMovieMotionHumanVariation,
  IAutoMovieProficiency,
} from "@automovie/interface";

import { HUMAN_VARIATION_DRAW_TRUNCATE } from "./HUMAN_VARIATION_DRAW_TRUNCATE";
import { humanVariationDrawQuantity } from "./humanVariationDrawQuantity";
import { prepareHumanVariationDrawNormals } from "./prepareHumanVariationDrawNormals";

/**
 * Draw a bounded one-component variation in the spread's unit.
 *
 * Shrink the standard deviation to fit the bound before sampling. With no
 * positive spread or room, return zero without reading the series.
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
  return (
    Math.min(1, bound / (HUMAN_VARIATION_DRAW_TRUNCATE * sigma)) *
    sigma *
    NORMALS(source.series(key))[0]!
  );
}

/**
 * The one normal value of an offset.
 */
const NORMALS: ReturnType<typeof prepareHumanVariationDrawNormals> =
  prepareHumanVariationDrawNormals(1);
