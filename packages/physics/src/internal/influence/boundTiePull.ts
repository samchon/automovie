import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { SPARE } from "../free-flight/SPARE";
import type { IFrameBound } from "./IFrameBound";
import type { ISpanBound } from "./ISpanBound";
import { boundCurveMotion } from "./boundCurveMotion";
import { boundSpan } from "./boundSpan";

/**
 * Bound the pull of a tie from above over `[from, to)`, in which neither it nor its points have a knot, as if its size were 1.
 *
 * With the way `w` and the length `l`, that pull is `stretch (w / l - 1) + damping (w' / l - w l' / l²)`. Each part
 * takes the end of the ranges of `w`, `w'`, `l` and `l'` that makes it greatest. So the bound comes down to the pull
 * itself as the time gets shorter.
 *
 * @param points Its points at the begin, one frame each.
 * @param bounds How far and how fast they go.
 * @returns Newtons, not below 0. Infinity where the length may come down to 0 in that time.
 */
export function boundTiePull(
  { length: stated, stretch, damping }:AutoMoviePhysicsInfluencePreparing.ILaw.ITie,
  points: readonly Float64Array[],
  bounds: readonly IFrameBound[],
  from: number,
  to: number,
): number {
  const seconds: number = upperSum(to, -from);
  let shortest: number = 0;
  let longest: number = 0;
  let fastest: number = 0;
  for (let k: number = 0; k + 1 < points.length; ++k) {
    const span: ISpanBound = boundSpan(points[k]!, points[k + 1]!, bounds[k]!, bounds[k + 1]!, seconds);
    shortest += span.least;
    longest = upperSum(longest, span.greatest);
    fastest = upperSum(fastest, span.fastest);
  }
  if (longest === Infinity) return Infinity;

  const value: Float64Array = new Float64Array(1);
  const rate: Float64Array = new Float64Array(1);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(stated, from, "right", value, rate);
  const own: number = value[0]!;
  const motion: ReturnType<typeof boundCurveMotion> = boundCurveMotion(stated, from, to);
  const slide: number = upperSum(upperProduct(motion.speed, seconds), 2 * SPARE * motion.reach);
  const least: number = own - slide;
  const most: number = own + slide;
  if (least <= 0) return Infinity;
  if (longest <= least) return 0;

  const ratio: number = longest / least;
  let pull: number = stretch * (ratio - 1);
  let terms: number = stretch * ratio;
  if (damping > 0) {
    /** Least rate of the length. The way is relieved by one that grows. */
    const winds: number = rate[0]! - upperProduct(motion.acceleration, seconds) - 2 * SPARE * motion.speed;
    const strains: number = fastest / (fastest > 0 ? least : most);
    const relieves: number = winds > 0
      ? (shortest / most) * (winds / most)
      : ratio * (winds / least);
    pull += damping * (strains - relieves);
    terms += damping * (Math.abs(strains) + Math.abs(relieves));
  }
  return Math.max(0, pull + 2 * SPARE * terms);
}
