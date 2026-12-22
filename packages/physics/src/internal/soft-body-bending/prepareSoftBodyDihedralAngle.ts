/**
 * Prepare the signed angle between the normals of the two triangles of one
 * dihedral bend, radians in `[-pi, pi]`: zero for a flat pair, the sign
 * telling which way the pair folds. Zero when either triangle has no normal.
 *
 * Jolt Physics (MIT),
 * `SoftBodySharedSettings::CalculateBendConstraintConstants` and
 * `SoftBodyMotionProperties::ApplyDihedralBendConstraints`: with e = x1 -
 * x0, n1 = e x (x2 - x0) and n2 = (x3 - x0) x e, the angle is sign((n2 x n1) .
 * e) acos(n1 . n2 / (|n1| |n2|)). This takes it as atan2((n2 x n1) . e / |e|,
 * n1 . n2), the same angle without acos's loss of precision near a flat or a
 * fully folded pair. Jolt also skips an edge shorter than 1e-6 m, and normals whose
 * squared lengths multiply to under 1e-24 m^8, which its 32-bit numbers no longer
 * resolve. Two faces of a millimetre's size already lie there, and the angle would
 * jump to zero as a cloth presses them, so binary64 keeps every pair that has normals.
 * The rest angle and every sweep use this one function, so an unforced rest
 * has zero residual exactly.
 */
export function prepareSoftBodyDihedralAngle(
  x0: number,
  x1: number,
  x2: number,
  x3: number,
): (values: ArrayLike<number>) => number {
  const p0: number = x0 * 3;
  const p1: number = x1 * 3;
  const p2: number = x2 * 3;
  const p3: number = x3 * 3;
  return (values: ArrayLike<number>): number => {
    const ox: number = values[p0];
    const oy: number = values[p0 + 1];
    const oz: number = values[p0 + 2];
    const ex: number = values[p1] - ox;
    const ey: number = values[p1 + 1] - oy;
    const ez: number = values[p1 + 2] - oz;
    const length: number = Math.sqrt(ex * ex + ey * ey + ez * ez);
    const ax: number = values[p2] - ox;
    const ay: number = values[p2 + 1] - oy;
    const az: number = values[p2 + 2] - oz;
    const bx: number = values[p3] - ox;
    const by: number = values[p3 + 1] - oy;
    const bz: number = values[p3 + 2] - oz;
    // n1 = e x a, n2 = b x e.
    const n1x: number = ey * az - ez * ay;
    const n1y: number = ez * ax - ex * az;
    const n1z: number = ex * ay - ey * ax;
    const n2x: number = by * ez - bz * ey;
    const n2y: number = bz * ex - bx * ez;
    const n2z: number = bx * ey - by * ex;
    if (
      (n1x * n1x + n1y * n1y + n1z * n1z) *
        (n2x * n2x + n2y * n2y + n2z * n2z) ===
      0
    )
      return 0;
    const cx: number = n2y * n1z - n2z * n1y;
    const cy: number = n2z * n1x - n2x * n1z;
    const cz: number = n2x * n1y - n2y * n1x;
    return Math.atan2(
      (cx * ex + cy * ey + cz * ez) / length,
      n1x * n2x + n1y * n2y + n1z * n2z,
    );
  };
}
