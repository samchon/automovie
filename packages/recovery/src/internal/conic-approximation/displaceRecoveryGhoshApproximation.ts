import type {
  IAutoMovieGhoshConicApproximationDisplacement,
} from "../contracts";

/**
 * Measures a unique normal intersection with a compactified bitangent conic.
 *
 * With `rho = w / (1 + w)`, the implicit conic is
 * `(1 - rho)^2 * l1^2 - 4 * rho^2 * l0 * l2 = 0` in the barycentric coordinates
 * of the endpoint tangent triangle. At `rho = 1` it is the union of the
 * triangle's two tangent edges, used only as a boundary search limit. A double
 * algebraic root counts as one geometric intersection.
 *
 * @reference [Ghosh, Petitjean and Vegter, Approximation by Conic Splines](https://www.math.rug.nl/~gert/documents/2007/approximation-by-conics.pdf) measures displacement on the source normal. Eliminating the quadratic Bernstein parameter squares its middle coefficient of two, giving the factor four above.
 *
 * @param coordinate The source point and its Euclidean unit normal in the
 *   tangent triangle; normal coordinates are per millimetre.
 * @param rho The compactified weight.
 * @returns The normal displacement in millimetres for a unique intersection
 *   inside the positive tangent triangle, or `undefined` for none or two
 *   distinct valid roots.
 */
export function displaceRecoveryGhoshApproximation(
  coordinate: IAutoMovieGhoshConicApproximationDisplacement.ICoordinate,
  rho: number,
): number | undefined {
  if (rho < 0 || rho > 1) return undefined;
  const l: readonly number[] = coordinate.value;
  const n: readonly number[] = coordinate.normal;
  const l0: number = l[0]!;
  const l1: number = l[1]!;
  const l2: number = l[2]!;
  const n0: number = n[0]!;
  const n1: number = n[1]!;
  const n2: number = n[2]!;
  const omRho: number = 1 - rho;
  const conic: number = omRho * omRho;
  const triangle: number = 4 * rho * rho;
  const normalScale: number = Math.max(
    Math.abs(n0),
    Math.abs(n1),
    Math.abs(n2),
  );
  if (normalScale === 0) return undefined;

  // Scale d=L*t so all quadratic coefficients are dimensionless. This keeps
  // coefficient admission unchanged when the caller changes physical units.
  const length: number = 1 / normalScale;
  // An overflowing reciprocal cannot serve as the displacement scale.
  if (length === Infinity) return undefined;
  const m0: number = n0 * length;
  const m1: number = n1 * length;
  const m2: number = n2 * length;
  const a1: number = conic * (m1 * m1);
  const a2: number = triangle * m0 * m2;
  const b1: number = 2 * conic * l1 * m1;
  const b2: number = triangle * (l0 * m2 + l2 * m0);
  const c1: number = conic * (l1 * l1);
  const c2: number = triangle * l0 * l2;
  const a: number = a1 - a2;
  const b: number = b1 - b2;
  const c: number = c1 - c2;
  // Relative binary64 allowance for coefficient cancellation, discriminant
  // and triangle membership on the scaled quadratic, independent of mm.
  const roundoff: number = 128 * Number.EPSILON;
  let root0: number;
  let root1: number = 0;
  let rootCount: number = 1;
  if (Math.abs(a) <= roundoff * (Math.abs(a1) + Math.abs(a2))) {
    // A constant restriction has either no roots or a continuum of them.
    if (Math.abs(b) <= roundoff * (Math.abs(b1) + Math.abs(b2)))
      return undefined;
    root0 = -c / b;
  } else {
    const discriminant: number = b * b - 4 * a * c;
    const uncertainty: number = roundoff * (b * b + 4 * Math.abs(a * c));
    if (discriminant < -uncertainty) return undefined;
    if (discriminant <= 0) {
      root0 = -b / (2 * a);
    } else {
      const stable: number =
        -0.5 * (b + (b < 0 ? -1 : 1) * Math.sqrt(discriminant));
      if (stable === 0) {
        root0 = -b / (2 * a);
      } else {
        root0 = stable / a;
        root1 = c / stable;
        rootCount = 2;
      }
    }
  }
  const absL0: number = Math.abs(l0);
  const absL1: number = Math.abs(l1);
  const absL2: number = Math.abs(l2);
  let validCount: number = 0;
  let valid0: number = 0;
  for (let i: number = 0; i < rootCount; ++i) {
    const t: number = i === 0 ? root0 : root1;
    // A vanishing leading coefficient leaves no root to divide out.
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (Math.abs(t) === Infinity) continue;
    const d0: number = t * m0;
    if (l0 + d0 < -roundoff * (1 + absL0 + Math.abs(d0))) continue;
    const d1: number = t * m1;
    if (l1 + d1 < -roundoff * (1 + absL1 + Math.abs(d1))) continue;
    const d2: number = t * m2;
    if (l2 + d2 < -roundoff * (1 + absL2 + Math.abs(d2))) continue;
    if (validCount === 0) {
      valid0 = t;
      validCount = 1;
    } else if (t !== valid0) {
      return undefined;
    }
  }
  if (validCount !== 1) return undefined;
  const distance: number = valid0 * length;
  // Restoring millimetres can overflow even with a resolved scaled root.
  return Math.abs(distance) === Infinity ? undefined : distance;
}
