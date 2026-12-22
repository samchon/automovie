import type { IFabricStrainLimit } from "./IFabricStrainLimit";

/**
 * Take over into a face's load what the stretch limit gives at its strain, the
 * multiplier update of the augmented Lagrangian method: Nocedal and Wright, "Numerical
 * Optimization" (2006), section 17.3. The penalty then holds the limit at its own
 * stiffness, which never grows. The load is the matrix added to C = F^T F in
 * `strainPenalty`. It falls once the face lies below the target again, and stays
 * between the target and the limit.
 *
 * @param loads Entries 11, 22 and 12 for each face.
 */
export function holdFabricStrain(
  limit: IFabricStrainLimit,
  uu: number,
  vv: number,
  uv: number,
  loads: Float64Array,
  face: number,
): void {
  const major: number = (uu + vv + Math.hypot(uu - vv, 2 * uv)) / 2;
  if (major > limit.target && major <= limit.end) return;
  let a: number = uu - limit.target + loads[3 * face]!;
  let b: number = vv - limit.target + loads[3 * face + 1]!;
  let c: number = uv + loads[3 * face + 2]!;
  // Keep the positive part.
  const span: number = Math.hypot(a - b, 2 * c);
  const high: number = (a + b + span) / 2;
  if (high <= 0) {
    a = 0;
    b = 0;
    c = 0;
  } else if (high < span) {
    const share: number = high / span;
    const low: number = high - span;
    a = share * (a - low);
    b = share * (b - low);
    c *= share;
  }
  loads[3 * face] = a;
  loads[3 * face + 1] = b;
  loads[3 * face + 2] = c;
}
