import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

/** Least share of the speed that is told apart from none. A body then rises again by a thousandth of its fall. */
const LEAST: number = 1 / 32;

/**
 * Find how strongly a spring has to be damped so that a body leaves it with a share of the speed
 * with which it came.
 *
 * The spring only pushes, so the body leaves where the damper has used up the push and not where
 * the depth is 0. With the ratio `z` the share is `exp(-2 z acos(z) / sqrt(1 - z z))`, and above 1
 * the same with the hyperbolic functions.
 *
 * @param restitution The share, from 0 to 1.
 * @returns The ratio to the damping that just lets nothing swing.
 * @reference Schwager and Pöschel, Coefficient of restitution and linear-dashpot model revisited,
 *   Granular Matter 9, 2007: the end of the touch where the force is 0. The form above follows
 *   from their equation of motion.
 */
export function readDampingRatio(restitution: number): number {
  const wanted: number = Math.max(LEAST, restitution);
  let [low, high]: [number, number] = [0, MOST];
  for (let turn: number = 0; turn < 50; ++turn) {
    const middle: number = (low + high) / 2;
    if (shareOf(middle) > wanted) low = middle;
    else high = middle;
  }
  return restitution >= 1 ? 0 : (low + high) / 2;
}

/** Damping ratio at which less than that share is left. */
const MOST: number = 4;

/** Share of the speed that a damping ratio leaves. */
function shareOf(ratio: number): number {
  const square: number = Math.abs(1 - ratio * ratio);
  if (square < 1e-12) return Math3.exp(-2);
  const root: number = Math.sqrt(square);
  return Math3.exp(
    (-2 * ratio * (ratio < 1 ? Math3.acos(ratio) : Math3.log(ratio + root))) / root,
  );
}
