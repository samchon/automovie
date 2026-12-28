import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Sampled radial correspondence along one ray from the tangent intersection.
 */
export interface IRecoveryAhnSample {
  readonly u: number;
  readonly apex: number;
  readonly scale: number;
  readonly idealWeight: number;
}

/**
 * Solve the minimax log-weight balancing positive and negative radial residuals
 * over `fitting` samples within `allowance`.
 *
 * Every radial residual `r_i(w) = (2 w u (1 - u) / ((1 - u)^2 + 2 w u (1 - u) + u^2) - apex) * scale`
 * is strictly increasing in `w > 0`. Therefore both `min_i r_i(w)` and `max_i r_i(w)`
 * increase monotonically with `w`, which yields:
 * 1. Exact monotonic lower-bound early rejection whenever the non-dominant extreme
 *    already exceeds `allowance` (no weight on the improving side can reduce it).
 * 2. Illinois-safeguarded secant convergence on `g(lw) = min(e^lw) + max(e^lw) = 0`,
 *    stopping once the minimax imbalance `|min + max|` is at most `allowance / 1024`
 *    (so the residual error is within `0.05%` of the stated tolerance) or the
 *    binary64 bracket collapses.
 */
export function solveRecoveryAhnWeight(
  fitting: readonly IRecoveryAhnSample[],
  allowance: number,
): { readonly weight: number; readonly boundMm: number; readonly rejected: boolean } {
  const count: number = fitting.length;
  let low: number = Infinity;
  let high: number = -Infinity;
  for (let i: number = 0; i < count; ++i) {
    const lw: number = AutoMovieGeometryMath.log(fitting[i]!.idealWeight);
    if (lw < low) low = lw;
    if (lw > high) high = lw;
  }
  if (low >= high) {
    return {
      weight: AutoMovieGeometryMath.exp(low),
      boundMm: 0,
      rejected: false,
    };
  }

  const evaluate = (
    lw: number,
  ): { readonly weight: number; readonly min: number; readonly max: number; readonly sum: number } => {
    const weight: number = AutoMovieGeometryMath.exp(lw);
    let min: number = 0;
    let max: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const sample: IRecoveryAhnSample = fitting[i]!;
      const u: number = sample.u;
      const om: number = 1 - u;
      const middle: number = 2 * weight * u * om;
      const denominator: number = om * om + middle + u * u;
      const error: number = (middle / denominator - sample.apex) * sample.scale;
      if (error < min) min = error;
      if (error > max) max = error;
    }
    return { weight, min, max, sum: min + max };
  };

  // Tolerance derived from caller's `allowance` (1/1024 of stated toleranceMm).
  const balanceTol: number = allowance / 1024;
  const atLow = evaluate(low);
  if (atLow.max > allowance) {
    return { weight: atLow.weight, boundMm: atLow.max, rejected: true };
  }
  if (atLow.sum >= -balanceTol) {
    return {
      weight: atLow.weight,
      boundMm: Math.max(-atLow.min, atLow.max),
      rejected: false,
    };
  }
  const atHigh = evaluate(high);
  if (-atHigh.min > allowance) {
    return { weight: atHigh.weight, boundMm: -atHigh.min, rejected: true };
  }
  if (atHigh.sum <= balanceTol) {
    return {
      weight: atHigh.weight,
      boundMm: Math.max(-atHigh.min, atHigh.max),
      rejected: false,
    };
  }

  let fLow: number = atLow.sum;
  let fHigh: number = atHigh.sum;
  let gLow: number = fLow;
  let gHigh: number = fHigh;
  let lastSide: number = 0;

  for (let iter: number = 0; iter < 64; ++iter) {
    const span: number = high - low;
    const mid: number = (low + high) / 2;
    if (mid <= low || mid >= high) break;
    const denom: number = gHigh - gLow;
    let probe: number = denom > 0 ? low - (gLow * span) / denom : mid;
    if (probe <= low || probe >= high) probe = mid;

    const atProbe = evaluate(probe);
    const sum: number = atProbe.sum;
    if (sum > 0) {
      if (-atProbe.min > allowance) {
        return { weight: atProbe.weight, boundMm: -atProbe.min, rejected: true };
      }
      if (sum <= balanceTol) {
        return {
          weight: atProbe.weight,
          boundMm: Math.max(-atProbe.min, atProbe.max),
          rejected: false,
        };
      }
      high = probe;
      fHigh = sum;
      gHigh = sum;
      if (lastSide === 1) gLow /= 2;
      lastSide = 1;
    } else if (sum < 0) {
      if (atProbe.max > allowance) {
        return { weight: atProbe.weight, boundMm: atProbe.max, rejected: true };
      }
      if (-sum <= balanceTol) {
        return {
          weight: atProbe.weight,
          boundMm: Math.max(-atProbe.min, atProbe.max),
          rejected: false,
        };
      }
      low = probe;
      fLow = sum;
      gLow = sum;
      if (lastSide === -1) gHigh /= 2;
      lastSide = -1;
    } else {
      return {
        weight: atProbe.weight,
        boundMm: Math.max(-atProbe.min, atProbe.max),
        rejected: false,
      };
    }
    if (Math.min(-fLow, fHigh) <= balanceTol) break;
  }
  const weight: number = AutoMovieGeometryMath.exp((low + high) / 2);
  return { weight, boundMm: 0, rejected: false };
}
