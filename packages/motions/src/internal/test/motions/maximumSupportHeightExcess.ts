import { AutoMovieCoreMath } from "@automovie/core";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

/**
 * Maximize the displayed quadratic minus the solo walk's height over
 * every polynomial overlap. Both heights are relative to the initial root.
 * Work in the solo polynomial's own normalized time, independently of
 * the spline controls and Bernstein conversion used by the planner.
 */
export function maximumSupportHeightExcess(
  actual: IAutoMovieMotionHumanPreparedCurve,
  solo: IAutoMovieMotionHumanPreparedCurve,
): number {
  const width = solo.degree + 1;
  const n = actual.degree + 1;
  const origin = actual.coefficients[n]! - solo.coefficients[width]!;
  const offset = actual.times[0]! - solo.times[0]!;
  let maximum = -Infinity;
  let i = 0;
  let j = 0;
  while (i + 1 < actual.times.length && j + 1 < solo.times.length) {
    const left = actual.times[i]!;
    const right = actual.times[i + 1]!;
    const from = solo.times[j]! + offset;
    const to = solo.times[j + 1]! + offset;
    const span = to - from;
    const low = Math.max(0, (left - from) / span);
    const high = Math.min(1, (right - from) / span);
    if (low <= high && span > 0) {
      const a = (i * 3 + 1) * n;
      const b = (j * 3 + 1) * width;
      const delta = from - left;
      const x = actual.coefficients[a]! - origin;
      const v = actual.coefficients[a + 1]!;
      const q = actual.coefficients[a + 2]!;
      for (let k = 3; k < n; ++k)
        if (actual.coefficients[a + k] !== 0)
          throw new Error("A shared pelvis interval is not quadratic");
      const diff = Array.from({ length: Math.max(3, width) }, (_, k) =>
        k < width ? -solo.coefficients[b + k]! * span ** k : 0);
      diff[0]! += x + delta * (v + delta * q);
      diff[1]! += span * (v + 2 * delta * q);
      diff[2]! += span ** 2 * q;
      const slope = diff.slice(1).map((value, k) => (k + 1) * value);
      const roots = slope.some((value) => value !== 0)
        ? AutoMovieCoreMath.polynomialUnitRoots(slope)
        : [];
      for (const u of [low, high, ...roots])
        if (low <= u && u <= high)
          maximum = Math.max(maximum, diff.reduceRight((sum, value) => sum * u + value, 0));
    }
    if (right <= to) ++i;
    if (to <= right) ++j;
  }
  if (!Number.isFinite(maximum)) throw new Error("No overlapping pelvis intervals");
  return maximum;
}
