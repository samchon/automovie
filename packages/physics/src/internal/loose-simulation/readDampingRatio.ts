import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

/**
 * Dimensionless restitution floor (`1/32`).
 *
 * In the linear-dashpot contact law (Schwager & Pöschel, 2007), `e(ζ) → 0`
 * only asymptotically as `ζ → ∞`, so exact `e = 0` has no finite damping ratio.
 * Flooring at `1/32` keeps rebound height `e² = 1/1024 < 0.1%` of drop height
 * while bounding the damping ratio below {@link MOST} (`ζ ≈ 1.48`). Invariant
 * under length, mass, and time unit rescaling.
 */
const LEAST: number = 1 / 32;

/**
 * Find how strongly a spring has to be damped so that a body leaves it with a share of the speed
 * with which it came.
 *
 * The spring only pushes, so the body leaves where the damper has used up the push and not where
 * the depth is 0. With the ratio `z` the share is `exp(-2 z acos(z) / sqrt(1 - z z))`, and above 1
 * the same with the hyperbolic functions. Fifty bisections over `[0, MOST]` narrow `ζ` to
 * `MOST / 2^50 < 4e-15`, returning the midpoint.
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

/**
 * Dimensionless upper bracket for bisection (`ζ = 4`), where
 * `shareOf(4) ≈ 0.0053 < LEAST`, guaranteeing a valid root bracket for all
 * `wanted ∈ [LEAST, 1]`. Invariant under unit rescaling.
 */
const MOST: number = 4;

/**
 * Dimensionless Taylor crossover `|1 - ζ²| < 1e-12` around critical damping
 * `ζ = 1`, where `e(ζ) = exp(-2) * (1 + (2/3)(1 - ζ²) + O((1 - ζ²)²))`.
 * Evaluating the closed-form limit `exp(-2)` inside this band bounds relative
 * truncation error below `6.7e-13` while avoiding `0/0` catastrophic
 * cancellation in `acos(ζ) / sqrt(1 - ζ²)` and `acosh(ζ) / sqrt(ζ² - 1)` in
 * binary64. Invariant under length, mass, and time unit rescaling.
 */
const CRITICAL_BAND: number = 1e-12;

/** Share of the speed that a damping ratio leaves. */
function shareOf(ratio: number): number {
  const square: number = Math.abs(1 - ratio * ratio);
  if (square < CRITICAL_BAND) return Math3.exp(-2);
  const root: number = Math.sqrt(square);
  return Math3.exp(
    (-2 * ratio * (ratio < 1 ? Math3.acos(ratio) : Math3.log(ratio + root))) / root,
  );
}
