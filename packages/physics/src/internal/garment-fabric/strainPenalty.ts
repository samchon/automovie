import type { IFabricStrainLimit } from "./IFabricStrainLimit";

/**
 * For C = F^T F, penalize squared distance from the matrix interval
 * C <= start I. Return energy per unit rest area and write the additional
 * second Piola stress and the derivative of the positive part of C.
 * The inactive, rank-one and full-rank branches avoid eigenvectors at
 * repeated singular values.
 */
export function strainPenalty(
  limit: IFabricStrainLimit,
  uu: number,
  vv: number,
  uv: number,
  out: Float64Array,
): number {
  const a = uu - limit.start, b = vv - limit.start;
  if (a <= 0 && b <= 0 && a * b >= uv * uv) return 0;
  const k = limit.stiffness / 2;
  if (a >= 0 && b >= 0 && a * b >= uv * uv) {
    out[0] = k * a;
    out[1] = k * b;
    out[2] = k * uv;
    out[3] = 1;
    out.fill(0, 4, 7);
    return k / 4 * (a * a + b * b + 2 * uv * uv);
  }
  const span = Math.hypot(a - b, 2 * uv);
  const major = (a + b + span) / 2;
  const x = (1 + (a - b) / span) / 2;
  const y = 1 - x, z = uv / span;
  out[0] = k * major * x;
  out[1] = k * major * y;
  out[2] = k * major * z;
  out[3] = major / span;
  out[4] = x;
  out[5] = y;
  out[6] = z;
  return k / 4 * major * major;
}
