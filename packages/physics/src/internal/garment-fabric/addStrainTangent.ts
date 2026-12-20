import type { IFabricStrainLimit } from "./IFabricStrainLimit";

/**
 * Differentiate F S in the two yarn columns. For one active direction
 * with projector P and complement Q,
 * d(C+) = r dC + (1-r) P tr(P dC) - r Q tr(Q dC), where r is the
 * divided difference of the positive part across the two eigenvalues.
 */
export function addStrainTangent(
  limit: IFabricStrainLimit,
  u: Float64Array,
  v: Float64Array,
  stress: Float64Array,
  local: Float64Array,
): void {
  const r = stress[3]!, x = stress[4]!, y = stress[5]!, z = stress[6]!;
  const k = limit.stiffness / 2;
  for (let j = 0; j < 6; ++j) {
    const a = j < 3 ? 2 * u[j]! : 0;
    const b = j < 3 ? 0 : 2 * v[j - 3]!;
    const c = j < 3 ? v[j]! : u[j - 3]!;
    const d = (1 - r) * (x * a + y * b + 2 * z * c);
    const e = r * (y * a + x * b - 2 * z * c);
    const ds = k * (r * a + d * x - e * y);
    const dt = k * (r * b + d * y - e * x);
    const dg = k * (r * c + (d + e) * z);
    for (let i = 0; i < 3; ++i) {
      local[6 * i + j]! += u[i]! * ds + v[i]! * dg;
      local[6 * (i + 3) + j]! += u[i]! * dg + v[i]! * dt;
    }
    local[6 * (j % 3) + j]! += stress[j < 3 ? 0 : 2]!;
    local[6 * (3 + j % 3) + j]! += stress[j < 3 ? 2 : 1]!;
  }
}
