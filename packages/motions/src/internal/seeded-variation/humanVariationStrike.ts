import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { HUMAN_VARIATION_ACROSS } from "./HUMAN_VARIATION_ACROSS";
import { HUMAN_VARIATION_DRAW_TRUNCATE } from "./HUMAN_VARIATION_DRAW_TRUNCATE";
import { HUMAN_VARIATION_SPREADS } from "./HUMAN_VARIATION_SPREADS";
import { drawTruncatedNormalHumanVariationDisc } from "./drawTruncatedNormalHumanVariationDisc";
import { humanVariationDrawQuantity } from "./humanVariationDrawQuantity";

/**
 * The tangent offset of no variation: the region's own point.
 */
const HUMAN_VARIATION_CENTRE: IAutoMovieMotionHumanVariation.ITangent = {
  up: 0,
  out: 0,
};

/**
 * Draw a tangent offset inside the strike's region.
 *
 * Offsets use metres. A known travel direction narrows cross-travel scatter.
 * The draw shrinks to fit the radius. Without a source or positive radius,
 * return the shared centre.
 */
export function humanVariationStrike(
  source: IAutoMovieMotionHumanVariation.ISource | undefined,
  key: string,
  props: IAutoMovieMotionHumanVariation.IStrike,
): IAutoMovieMotionHumanVariation.ITangent {
  if (source === undefined || props.radius <= 0) return HUMAN_VARIATION_CENTRE;
  const intent: number =
    humanVariationDrawQuantity(
      source,
      "path",
      HUMAN_VARIATION_SPREADS.strike,
    ) * props.radius;
  const length: number = Math.hypot(
    props.along?.up ?? 0,
    props.along?.out ?? 0,
  );
  const along: IAutoMovieMotionHumanVariation.ITangent =
    length > 1e-9
      ? { up: props.along!.up / length, out: props.along!.out / length }
      : { up: 1, out: 0 };
  const spreads: [number, number] = [
    source.variation *
      Math.hypot(intent, (length > 1e-9 ? 1 : HUMAN_VARIATION_ACROSS) * props.scatter),
    source.variation * Math.hypot(intent, HUMAN_VARIATION_ACROSS * props.scatter),
  ];
  const shrink: number = Math.min(
    1,
    props.radius /
      (HUMAN_VARIATION_DRAW_TRUNCATE * Math.max(...spreads)),
  );
  const [a, b] = drawTruncatedNormalHumanVariationDisc(source.series(key));
  const first: number = shrink * spreads[0] * a;
  const second: number = shrink * spreads[1] * b;
  return {
    up: along.up * first - along.out * second,
    out: along.out * first + along.up * second,
  };
}
