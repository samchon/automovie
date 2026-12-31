/**
 * Whether a symmetric tensor can be the inertia of a rigid body.
 *
 * Its principal moments are nonnegative and none exceeds the sum of the other
 * two. The principal values of `(tr I / 2) E - I` are half of what each moment
 * lacks to that sum, and two of them add up to a moment of `I`. So both hold
 * when this one matrix is positive semidefinite. Rods and flat plates lie on
 * the boundary, and rounding of their entries puts the tensor on either side of
 * it. So a violation no larger than that rounding is admitted.
 *
 * @param xx Moment about x, kg m². The other moments follow.
 * @param yz Matrix entry `yz`, kg m². The entries `zx` and `xy` follow.
 */
export function isRigidInertia(
  xx: number,
  yy: number,
  zz: number,
  yz: number,
  zx: number,
  xy: number,
): boolean {
  const scale: number = Math.max(
    Math.abs(xx), Math.abs(yy), Math.abs(zz),
    Math.abs(yz), Math.abs(zx), Math.abs(xy),
  );
  if (scale === 0) return true;
  // An overflowed entry has no ratio to the others.
  if (scale === Infinity) return false;
  const a: number = xx / scale;
  const b: number = yy / scale;
  const c: number = zz / scale;
  const half: number = (a + b + c) / 2;
  return isSemidefinite(half - a, half - b, half - c, -yz / scale, -zx / scale, -xy / scale);
}

/**
 * Rounding admitted in a tensor whose largest entry is 1.
 *
 * Rotating a tensor and shifting it to another point rounds an entry about 16
 * times, 8 ε together. Half the trace less a moment takes half the errors of
 * three moments and rounds three times more, at most 14 ε. Each of the two
 * eliminations below enlarges an error at most four times, since no factor
 * exceeds 1. That is 224 ε, rounded up to a power of two.
 */
const ROUNDING: number = 256 * Number.EPSILON;

/** Eliminate the largest diagonal entry first, so no factor exceeds 1. */
function isSemidefinite(
  xx: number,
  yy: number,
  zz: number,
  yz: number,
  zx: number,
  xy: number,
): boolean {
  if (yy > xx && yy >= zz) return isSemidefinite(yy, xx, zz, zx, yz, xy);
  if (zz > xx) return isSemidefinite(zz, yy, xx, xy, zx, yz);
  const beside: number = Math.max(Math.abs(zx), Math.abs(xy));
  if (beside > xx + ROUNDING) return false;
  if (xx <= ROUNDING)
    return Math.min(xx, yy, zz) >= -ROUNDING && Math.max(beside, Math.abs(yz)) <= ROUNDING;
  const y: number = yy - (xy * xy) / xx;
  const z: number = zz - (zx * zx) / xx;
  const across: number = yz - (xy * zx) / xx;
  const large: number = Math.max(y, z);
  const small: number = Math.min(y, z);
  if (Math.abs(across) > large + ROUNDING) return false;
  return large <= ROUNDING
    ? small >= -ROUNDING
    : small - (across * across) / large >= -ROUNDING;
}
