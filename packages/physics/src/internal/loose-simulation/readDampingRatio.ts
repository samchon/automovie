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
 * the same with the hyperbolic functions. Safeguarded Newton in the log domain solves `g(z) = ln(e)`
 * to within `4 * Number.EPSILON * max(z, 1e-16) < 4e-15`, preserving exact bisection inside
 * {@link CRITICAL_BAND}.
 *
 * @param restitution The share, from 0 to 1.
 * @returns The ratio to the damping that just lets nothing swing.
 * @reference Schwager and Pöschel, Coefficient of restitution and linear-dashpot model revisited,
 *   Granular Matter 9, 2007: the end of the touch where the force is 0. The form above follows
 *   from their equation of motion.
 */
export function readDampingRatio(restitution: number): number {
  if (restitution >= 1) return 0;
  if (restitution <= LEAST) return LEAST_RATIO;
  return solveDampingRatio(restitution);
}

/**
 * Dimensionless upper bracket (`ζ = 4`), where `exp(g(4)) ≈ 0.0053 < LEAST`,
 * guaranteeing a valid root bracket for all `wanted ∈ [LEAST, 1]`. Invariant
 * under unit rescaling.
 */
const MOST: number = 4;

/** Maximum safeguarded Newton / bisection rounds (`MOST / 2^60 < 4e-18`). */
const MAX_TURNS: number = 60;

/**
 * Dimensionless Taylor crossover `|1 - ζ²| < 1e-12` around critical damping
 * `ζ = 1`, where `e(ζ) = exp(-2) * (1 + (2/3)(1 - ζ²) + O((1 - ζ²)²))`.
 * Inside this band `g(ζ)` evaluates to the closed-form limit `-2` and the
 * solver falls back to exact bisection, avoiding `0/0` catastrophic
 * cancellation in `acos(ζ) / sqrt(1 - ζ²)` and `acosh(ζ) / sqrt(ζ² - 1)` in
 * binary64. Invariant under length, mass, and time unit rescaling.
 */
const CRITICAL_BAND: number = 1e-12;

/** Solve `g(ζ) = ln(wanted)` for `wanted ∈ [LEAST, 1)`. */
function solveDampingRatio(wanted: number): number {
  const target: number = Math3.log(wanted);
  if (target === -2) return 1;
  let low: number;
  let high: number;
  let ratio: number;
  if (target > -2) {
    low = 0;
    high = 1;
    const u: number = -target;
    ratio = u <= 1
      ? u / (Math.PI - (2 * u) / Math.PI)
      : Math.sqrt(Math.max(0, 1 - 1.5 * (2 - u)));
  } else {
    low = 1;
    high = MOST;
    ratio = Math.sqrt(1 + 1.5 * (-2 - target));
  }
  if (ratio <= low || ratio >= high) ratio = 0.5 * (low + high);
  for (let turn: number = 0; turn < MAX_TURNS; ++turn) {
    const square: number = Math.abs((1 - ratio) * (1 + ratio));
    const tol: number = 4 * Number.EPSILON * Math.max(ratio, 1e-16);
    if (square < CRITICAL_BAND) {
      if (-2 > target) low = ratio;
      else high = ratio;
      if (high - low <= tol) return 0.5 * (low + high);
      ratio = 0.5 * (low + high);
      continue;
    }
    const root: number = Math.sqrt(square);
    const angle: number = ratio < 1
      ? Math3.acos(ratio)
      : ratio < 2
        ? logOnePlus((ratio - 1) + root)
        : Math3.log(ratio + root);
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
  return sum === 1 ? u : Math3.log(sum) * (u / (sum - 1));
}

/** Precomputed exact damping ratio at the restitution floor {@link LEAST}. */
const LEAST_RATIO: number = solveDampingRatio(LEAST);
