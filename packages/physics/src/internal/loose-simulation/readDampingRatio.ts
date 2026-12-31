import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Dimensionless restitution floor (`1/32`).
 *
 * In the linear-dashpot contact law (Schwager & Pöschel, 2007), `e(ζ) → 0`
 * only asymptotically as `ζ → ∞`, so exact `e = 0` has no finite damping ratio.
 * Flooring at `1/32 = 0.03125` keeps rebound height `e² = 1/1024 < 0.1%` of drop
 * height while placing the floor root between `ζ = 2.5` (`e ≈ 0.032744`) and
 * `ζ = 2.6` (`e ≈ 0.030589`), well below {@link MOST} (`ζ = 4`). Invariant
 * under length, mass, and time unit rescaling.
 */
const LEAST: number = 1 / 32;

/**
 * Exact degree-6 series reversion coefficients of `d + H(t) - 2 = 0` where
 * `d = ln(e) + 2` and `t = (ζ - 1) / (ζ + 1)`, with common denominator
 * `1_435_033_600_000` (`#8663`). Across `|d| <= 0.5` (`exp(-2.5) <= e <= exp(-1.5)`),
 * `ζ = (1 + T_6(d)) / (1 - T_6(d))` matches the exact inverse within `< 1e-7`
 * in zero iterations.
 */
const REVERT_1: number = -538_137_600_000 / 1_435_033_600_000;
const REVERT_2: number = -80_720_640_000 / 1_435_033_600_000;
const REVERT_3: number = -4_756_752_000 / 1_435_033_600_000;
const REVERT_4: number = 108_108_000 / 1_435_033_600_000;
const REVERT_5: number = 17_079_660 / 1_435_033_600_000;
const REVERT_6: number = -1_433_943 / 1_435_033_600_000;

/**
 * Find how strongly a spring has to be damped so that a body leaves it with a share of the speed
 * with which it came.
 *
 * The spring only pushes, so the body leaves where the damper has used up the push and not where
 * the depth is 0. With the ratio `z` the share is `exp(-2 z acos(z) / sqrt(1 - z z))`, and above 1
 * the same with the hyperbolic functions. Across the regular critical band `|ln(e) + 2| <= 0.5`
 * (`exp(-2.5) <= e <= exp(-1.5)`), the direct degree-6 rational reversion avoids `0/0`
 * cancellation and iterations altogether; outside that band safeguarded Newton solves
 * `g(z) = ln(e)` to {@link RATIO_TOLERANCE} (`1e-6`, bounding forward restitution error below
 * `π * 1e-6 < 3.2e-6` since `|de/dζ| <= π` at `ζ = 0`).
 *
 * @param restitution The share, from 0 to 1.
 * @param onIteration Optional observer invoked once per safeguarded Newton iteration (0 calls in the direct band).
 * @returns The ratio to the damping that just lets nothing swing.
 * @reference Schwager and Pöschel, Coefficient of restitution and linear-dashpot model revisited,
 *   Granular Matter 9, 2007: the end of the touch where the force is 0. The form above follows
 *   from their equation of motion.
 */
export function readDampingRatio(
  restitution: number,
  onIteration?: () => void,
): number {
  if (restitution >= 1) return 0;
  if (restitution <= LEAST) return LEAST_RATIO;
  return solveDampingRatio(restitution, onIteration);
}

/**
 * Dimensionless upper bracket (`ζ = 4`), where `exp(g(4)) ≈ 0.014091 < LEAST` (`0.03125`),
 * guaranteeing a valid root bracket for all `wanted ∈ [LEAST, 1]`. Invariant
 * under unit rescaling.
 */
const MOST: number = 4;

/** Maximum safeguarded Newton / bisection rounds. */
const MAX_TURNS: number = 32;

/**
 * Dimensionless damping-ratio tolerance (`1e-6`), derived from a `1e-3`
 * restitution budget (`|de/dζ| <= π` at `ζ = 0`, so `Δe <= π * 1e-6 < 3.2e-6`,
 * >300x below `1e-3`). Converges in 1-3 Newton iterations outside the direct band.
 */
const RATIO_TOLERANCE: number = 1e-6;

/**
 * Half-width `0.5` of the direct critical reversion band `|ln(e) + 2| <= 0.5`
 * (`exp(-2.5) <= e <= exp(-1.5)`), where the degree-6 Horner reversion in
 * `t = (ζ - 1) / (ζ + 1)` achieves `|Δζ| < 1e-7` with zero iterations.
 */
const DIRECT_REVERSION_BAND: number = 0.5;

/** Solve `g(ζ) = ln(wanted)` for `wanted ∈ [LEAST, 1)`. */
function solveDampingRatio(
  wanted: number,
  onIteration?: () => void,
): number {
  const target: number = AutoMovieGeometryMath.log(wanted);
  const delta: number = target + 2;
  if (Math.abs(delta) <= DIRECT_REVERSION_BAND) {
    const t: number =
      delta *
      (REVERT_1 +
        delta *
          (REVERT_2 +
            delta *
              (REVERT_3 +
                delta * (REVERT_4 + delta * (REVERT_5 + delta * REVERT_6)))));
    return (1 + t) / (1 - t);
  }
  let low: number;
  let high: number;
  let ratio: number;
  if (delta > 0) {
    low = 0;
    high = 1;
    const u: number = -target;
    ratio = u <= 1
      ? u / (Math.PI - (2 * u) / Math.PI)
      : Math.sqrt(Math.max(0, 1 - 1.5 * (2 - u)));
  } else {
    low = 1;
    high = MOST;
    ratio = Math.sqrt(1 + 1.5 * (-delta));
  }
  if (ratio <= low || ratio >= high) ratio = 0.5 * (low + high);
  for (let turn: number = 0; turn < MAX_TURNS; ++turn) {
    if (onIteration !== undefined) onIteration();
    const square: number = Math.abs((1 - ratio) * (1 + ratio));
    const tol: number = RATIO_TOLERANCE * Math.max(ratio, 1);
    const root: number = Math.sqrt(square);
    const angle: number = ratio < 1
      ? AutoMovieGeometryMath.acos(ratio)
      : ratio < 2
        ? logOnePlus((ratio - 1) + root)
        : AutoMovieGeometryMath.log(ratio + root);
    const value: number = (-2 * ratio * angle) / root;
    const residual: number = value - target;
    if (residual > 0) low = ratio;
    else high = ratio;
    if (residual === 0 || high - low <= tol) return ratio;
    const slope: number = ratio < 1
      ? (2 * (ratio * root - angle)) / (square * root)
      : (2 * (angle - ratio * root)) / (square * root);
    const step: number = slope < 0 ? residual / slope : 0;
    const next: number = ratio - step;
    if (slope < 0 && Math.abs(step) <= tol && next >= low && next <= high)
      return next;
    ratio = slope < 0 && next > low && next < high
      ? next
      : 0.5 * (low + high);
  }
  return 0.5 * (low + high);
}

/**
 * Evaluate `ln(1 + u)` for `u > 0` without cancellation near `u = 0`.
 *
 * @reference Goldberg, What Every Computer Scientist Should Know About Floating-Point
 *   Arithmetic, ACM Computing Surveys 23(1), 1991, Theorem 4 (Kahan's log1p identity).
 */
function logOnePlus(u: number): number {
  const sum: number = 1 + u;
  return sum === 1 ? u : AutoMovieGeometryMath.log(sum) * (u / (sum - 1));
}

/** Precomputed exact damping ratio at the restitution floor {@link LEAST}. */
const LEAST_RATIO: number = solveDampingRatio(LEAST);
