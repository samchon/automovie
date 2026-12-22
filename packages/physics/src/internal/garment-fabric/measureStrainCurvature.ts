import type { IFabricStrainLimit } from "./IFabricStrainLimit";

/**
 * Add the second derivative of `strainPenalty` to a face's six moduli, over the
 * changes `u . du`, `v . dv` and `u . dv + v . du` of its two yarns `u` and `v`. For one
 * active direction with projector P and complement Q,
 * d(C+) = r dC + (1-r) P tr(P dC) - r Q tr(Q dC), where r is the divided difference of
 * the positive part across the two eigenvalues.
 *
 * @param stress The penalty's output at the same strain.
 * @param moduli Entries 11, 12, 13, 22, 23 and 33 of the symmetric matrix.
 */
export function measureStrainCurvature(
  limit: IFabricStrainLimit,
  stress: Float64Array,
  moduli: Float64Array,
): void {
  const r: number = stress[3]!;
  const x: number = stress[4]!;
  const y: number = stress[5]!;
  const z: number = stress[6]!;
  const k: number = limit.stiffness / 2;
  const p: number = 2 * (1 - r);
  const q: number = 2 * r;
  moduli[0]! += k * (q + p * x * x - q * y * y);
  moduli[1]! += k * (p - q) * x * y;
  moduli[2]! += k * (p * x + q * y) * z;
  moduli[3]! += k * (q + p * y * y - q * x * x);
  moduli[4]! += k * (p * y + q * x) * z;
  moduli[5]! += k * (r + (p - q) * z * z);
}
