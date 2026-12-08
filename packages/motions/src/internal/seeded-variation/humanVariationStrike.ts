import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { HUMAN_VARIATION_ACROSS } from "./HUMAN_VARIATION_ACROSS";
import { HUMAN_VARIATION_CENTRE } from "./HUMAN_VARIATION_CENTRE";
import { HUMAN_VARIATION_DRAW_TRUNCATE } from "./HUMAN_VARIATION_DRAW_TRUNCATE";
import { HUMAN_VARIATION_SPREADS } from "./HUMAN_VARIATION_SPREADS";
import { drawTruncatedNormalHumanVariationDisc } from "./drawTruncatedNormalHumanVariationDisc";
import { humanVariationDrawQuantity } from "./humanVariationDrawQuantity";
import { humanVariationWidest } from "./humanVariationWidest";

/**
 * Draw a tangent offset inside the strike's region.
 *
 * Offsets use metres. A known travel direction narrows cross-travel scatter.
 * The draw shrinks by the one factor that fits the widest source's
 * (`humanVariationWidest`) truncated spread in the radius, so every performer
 * narrows alike and a skilled one stays narrower by the spread's ratio.
 * Without a source or positive radius, return the shared centre.
 */
export function humanVariationStrike(
  source: IAutoMovieMotionHumanVariation.ISource | undefined,
  key: string,
  props: IAutoMovieMotionHumanVariation.IStrike,
): IAutoMovieMotionHumanVariation.ITangent {
  if (source === undefined || props.radius <= 0) return HUMAN_VARIATION_CENTRE;
  const length: number = Math.hypot(
    props.along?.up ?? 0,
    props.along?.out ?? 0,
  );
  const along: IAutoMovieMotionHumanVariation.ITangent =
    length > 1e-9
      ? { up: props.along!.up / length, out: props.along!.out / length }
      : { up: 1, out: 0 };
  // The spreads along and across the travel: the intent scatter, a share of
  // the radius at the source's path skill, joined by the limb's own.
  function spreads(
    of: IAutoMovieMotionHumanVariation.ISource,
  ): [number, number] {
    const intent: number =
      humanVariationDrawQuantity(of, "path", HUMAN_VARIATION_SPREADS.strike) *
      props.radius;
    return [
      of.variation *
        Math.hypot(
          intent,
          (length > 1e-9 ? 1 : HUMAN_VARIATION_ACROSS) * props.scatter,
        ),
      of.variation * Math.hypot(intent, HUMAN_VARIATION_ACROSS * props.scatter),
    ];
  }
  const [first, second]: [number, number] = spreads(source);
  const shrink: number = Math.min(
    1,
    props.radius /
      (HUMAN_VARIATION_DRAW_TRUNCATE *
        Math.max(...spreads(humanVariationWidest(source)))),
  );
  const [a, b] = drawTruncatedNormalHumanVariationDisc(source.series(key));
  const u: number = shrink * first * a;
  const v: number = shrink * second * b;
  return {
    up: along.up * u - along.out * v,
    out: along.out * u + along.up * v,
  };
}
