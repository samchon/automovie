import type { IHumanQuadraticBandScaled } from "./HumanQuadraticBand";
import type { IHumanQuadraticWorkspaceWork } from "./IHumanQuadraticWorkspaceWork";

/*
 * Whether the multipliers' last change certifies the hard rows primal
 * infeasible (section 3.4): `δy` with `‖Aᵀδy‖∞ <= ε ‖δy‖∞` and `uᵀ max(δy,
 * 0)
 *
 * - Lᵀ min(δy, 0) < -ε ‖δy‖∞`, read unscaled. A soft row is never infeasible,
 *   so it is left out.
 * Parameter s: The scaled problem.
 * Parameter y: The scaled multipliers.
 * Parameter before: Their values one iteration before, consumed as delta-y
 * scratch; the next ADMM iteration overwrites them.
 * Parameter epsilon: The certificate's tolerance.
 * Parameter work: Disposable solve-local transpose product.
 * Returns: Whether the rows are certified infeasible.
 */
export function humanQuadraticBandInfeasible(
  s: IHumanQuadraticBandScaled,
  y: Float64Array,
  before: Float64Array,
  epsilon: number,
  work: IHumanQuadraticWorkspaceWork,
): boolean {
  const delta: Float64Array = before;
  let size: number = 0;
  let support: number = 0;
  for (let r: number = 0; r < s.m; ++r) {
    if (s.weight[r]! >= 0) {
      delta[r] = 0;
      continue;
    }
    const v: number = (s.e[r]! * (y[r]! - before[r]!)) / s.c;
    delta[r] = v;
    if (v === 0) continue;
    size = Math.max(size, Math.abs(v));
    if (v > 0) {
      const u: number = s.hi[r]! / s.e[r]!;
      support += u === Infinity ? Infinity : u * v;
    } else if (v < 0) {
      const l: number = s.lo[r]! / s.e[r]!;
      support += l === -Infinity ? Infinity : l * v;
    }
  }
  if (size <= 0 || support >= -epsilon * size) return false;

  // Aᵀδy unscaled: D⁻¹ Āᵀ E⁻¹ δy.
  const aty: Float64Array = work.transpose;
  aty.fill(0);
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
}
