import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";

/**
 * Whether the multipliers' last change certifies the hard rows primal
 * infeasible (section 3.4): `δy` with `‖Aᵀδy‖∞ <= ε ‖δy‖∞` and `uᵀ max(δy,
 * 0)
 *
 * - Lᵀ min(δy, 0) < -ε ‖δy‖∞`, read unscaled. A soft row is never infeasible,
 *   so it is left out.
 * Parameter s: The scaled problem.
 * Parameter epsilon: The certificate's tolerance.
 * Returns: The reader of whether the rows are certified infeasible, from the
 * scaled multipliers and their values one iteration before.
 */
export function prepareHumanQuadraticBandInfeasible(
  s: IHumanQuadraticBandScaled,
  epsilon: number,
): (y: Float64Array, before: Float64Array) => boolean {
  const hard: IHardRow[] = [];
  for (let row: number = 0; row < s.m; ++row) {
    if (s.weight[row]! >= 0) continue;
    const scale: number = s.e[row]!;
    hard.push({
      row,
      scale,
      lower: s.lo[row]! / scale,
      upper: s.hi[row]! / scale,
    });
  }
  return (y: Float64Array, before: Float64Array): boolean => {
    const delta: Float64Array = new Float64Array(s.m);
    let size: number = 0;
    let support: number = 0;
    for (const { row, scale, lower, upper } of hard) {
      const v: number = (scale * (y[row]! - before[row]!)) / s.c;
      delta[row] = v;
      if (v === 0) continue;
      size = Math.max(size, Math.abs(v));
      if (v > 0) support += upper === Infinity ? Infinity : upper * v;
      else if (v < 0) support += lower === -Infinity ? Infinity : lower * v;
    }
    if (size <= 0 || support >= -epsilon * size) return false;

    // Aᵀδy unscaled: D⁻¹ Āᵀ E⁻¹ δy.
    const aty: Float64Array = new Float64Array(s.n);
    for (let r: number = 0; r < s.m; ++r) {
      const change: number = delta[r]!;
      const scale: number = s.e[r]!;
      for (let a: number = s.start[r]!; a < s.start[r + 1]!; ++a) {
        const index: number = s.cols[a]!;
        aty[index] = aty[index]! + (s.vals[a]! * change) / scale;
      }
    }
    let norm: number = 0;
    for (let i: number = 0; i < s.n; ++i)
      norm = Math.max(norm, Math.abs(aty[i]! / s.d[i]!));
    return norm <= epsilon * size;
  };
}

interface IHardRow {
  row: number;
  scale: number;
  lower: number;
  upper: number;
}
