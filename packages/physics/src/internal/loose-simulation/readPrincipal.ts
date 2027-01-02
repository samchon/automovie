import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Read the principal values and axes of a symmetric matrix of three rows.
 *
 * Reads only the 6 upper-triangle entries. A caller bounding the residual can accept
 * identity axes for nearly diagonal tensors. Material decisions need the shear even
 * there. General symmetric tensors are diagonalized in closed form via
 * Smith's trigonometric eigenvalues followed by exact 2x2 orthogonal deflation.
 *
 * @reference Smith, Eigenvalues of a symmetric 3x3 matrix, Comm. ACM 4(4), 1961.
 * @reference Kopp, Efficient numerical diagonalization of hermitian 3x3 matrices, Int. J. Mod. Phys. C 19(3), 2008.
 */
export function readPrincipal(
  given: ArrayLike<number>,
  relativeTolerance: number = OFF_TOLERANCE,
): IPrincipal {
  const a00: number = given[0]!;
  const a01: number = given[1]!;
  const a02: number = given[2]!;
  const a11: number = given[4]!;
  const a12: number = given[5]!;
  const a22: number = given[8]!;
  const diagScale: number = Math.max(Math.abs(a00), Math.abs(a11), Math.abs(a22));
  const maxOff: number = Math.max(Math.abs(a01), Math.abs(a02), Math.abs(a12));
  if (maxOff <= relativeTolerance * diagScale) {
    return {
      values: [a00, a11, a22],
      axes: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1),
    };
  }
  // A scalar shift preserves the axes. Resolve the splitting of a nearly
  // isotropic stretch before adding its common part back to the values.
  const shift: number = maxOff <= OFF_TOLERANCE * diagScale
    ? Math.min(a00, a11, a22) : 0;
  const fullScale: number = shift === 0
    ? Math.max(diagScale, maxOff)
    : Math.max(a00 - shift, a11 - shift, a22 - shift, maxOff);
  const invScale: number = 1 / fullScale;
  // The reciprocal can overflow for a subnormal splitting.
  const m00: number = invScale === Infinity ? (a00 - shift) / fullScale : (a00 - shift) * invScale;
  const m01: number = invScale === Infinity ? a01 / fullScale : a01 * invScale;
  const m02: number = invScale === Infinity ? a02 / fullScale : a02 * invScale;
  const m11: number = invScale === Infinity ? (a11 - shift) / fullScale : (a11 - shift) * invScale;
  const m12: number = invScale === Infinity ? a12 / fullScale : a12 * invScale;
  const m22: number = invScale === Infinity ? (a22 - shift) / fullScale : (a22 - shift) * invScale;

  // Closed-form Smith trigonometric eigenvalues of scaled symmetric matrix M.
  const q: number = (m00 + m11 + m22) / 3;
  const d0: number = m00 - q;
  const d1: number = m11 - q;
  const d2: number = m22 - q;
  const p2: number =
    (d0 * d0 + d1 * d1 + d2 * d2 + 2 * (m01 * m01 + m02 * m02 + m12 * m12)) / 6;
  const p: number = Math.sqrt(p2);
  if (p === 0) {
    return {
      values: [a00, a11, a22],
      axes: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1),
    };
  }
  const invP: number = 1 / p;
  const b00: number = d0 * invP;
  const b01: number = m01 * invP;
  const b02: number = m02 * invP;
  const b11: number = d1 * invP;
  const b12: number = m12 * invP;
  const b22: number = d2 * invP;
  const detB: number =
    b00 * (b11 * b22 - b12 * b12) -
    b01 * (b01 * b22 - b12 * b02) +
    b02 * (b01 * b12 - b11 * b02);
  const halfDet: number = 0.5 * detB;
  const clamped: number = halfDet < -1 ? -1 : halfDet > 1 ? 1 : halfDet;
  // Pick the most isolated extreme eigenvalue directly from sign of det(B) (1 cos instead of 2):
  // det(B) >= 0 <=> phi <= pi/6 <=> eig0 - eig1 >= eig1 - eig2.
  const phi: number = AutoMovieGeometryMath.acos(clamped) / 3;
  const iso: number = detB >= 0
    ? q + 2 * p * AutoMovieGeometryMath.cos(phi)
    : q + 2 * p * AutoMovieGeometryMath.cos(phi + (2 * Math.PI) / 3);
  const r00: number = m00 - iso;
  const r11: number = m11 - iso;
  const r22: number = m22 - iso;
  // Cross products of row pairs: r0 x r1, r0 x r2, r1 x r2.
  const c01x: number = m01 * m12 - m02 * r11;
  const c01y: number = m02 * m01 - r00 * m12;
  const c01z: number = r00 * r11 - m01 * m01;
  const n01: number = c01x * c01x + c01y * c01y + c01z * c01z;

  const c02x: number = m01 * r22 - m02 * m12;
  const c02y: number = m02 * m02 - r00 * r22;
  const c02z: number = r00 * m12 - m01 * m02;
  const n02: number = c02x * c02x + c02y * c02y + c02z * c02z;

  const c12x: number = r11 * r22 - m12 * m12;
  const c12y: number = m12 * m02 - m01 * r22;
  const c12z: number = m01 * m12 - r11 * m02;
  const n12: number = c12x * c12x + c12y * c12y + c12z * c12z;

  let e0x: number;
  let e0y: number;
  let e0z: number;
  let bestN: number;
  if (n01 >= n02 && n01 >= n12) {
    e0x = c01x;
    e0y = c01y;
    e0z = c01z;
    bestN = n01;
  } else if (n02 >= n12) {
    e0x = c02x;
    e0y = c02y;
    e0z = c02z;
    bestN = n02;
  } else {
    e0x = c12x;
    e0y = c12y;
    e0z = c12z;
    bestN = n12;
  }
  if (bestN === 0) {
    return {
      values: [a00, a11, a22],
      axes: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1),
    };
  }
  const invE0: number = 1 / Math.sqrt(bestN);
  e0x *= invE0;
  e0y *= invE0;
  e0z *= invE0;

  // Orthonormal basis (u, v) for the orthogonal complement of e0.
  let ux: number;
  let uy: number;
  let uz: number;
  const ae0x: number = Math.abs(e0x);
  const ae0y: number = Math.abs(e0y);
  const ae0z: number = Math.abs(e0z);
  if (ae0x <= ae0y && ae0x <= ae0z) {
    // e0 x (1, 0, 0) = (0, e0z, -e0y)
    const invU: number = 1 / Math.sqrt(e0y * e0y + e0z * e0z);
    ux = 0;
    uy = e0z * invU;
    uz = -e0y * invU;
  } else if (ae0y <= ae0z) {
    // e0 x (0, 1, 0) = (-e0z, 0, e0x)
    const invU: number = 1 / Math.sqrt(e0x * e0x + e0z * e0z);
    ux = -e0z * invU;
    uy = 0;
    uz = e0x * invU;
  } else {
    // e0 x (0, 0, 1) = (e0y, -e0x, 0)
    const invU: number = 1 / Math.sqrt(e0x * e0x + e0y * e0y);
    ux = e0y * invU;
    uy = -e0x * invU;
    uz = 0;
  }
  const vx: number = e0y * uz - e0z * uy;
  const vy: number = e0z * ux - e0x * uz;
  const vz: number = e0x * uy - e0y * ux;

  // Deflate M onto span(u, v) and solve the exact closed-form 2x2 symmetric eigenproblem.
  const mux: number = m00 * ux + m01 * uy + m02 * uz;
  const muy: number = m01 * ux + m11 * uy + m12 * uz;
  const muz: number = m02 * ux + m12 * uy + m22 * uz;
  const mvx: number = m00 * vx + m01 * vy + m02 * vz;
  const mvy: number = m01 * vx + m11 * vy + m12 * vz;
  const mvz: number = m02 * vx + m12 * vy + m22 * vz;
  const s00: number = ux * mux + uy * muy + uz * muz;
  const s01: number = ux * mvx + uy * mvy + uz * mvz;
  const s11: number = vx * mvx + vy * mvy + vz * mvz;

  let cos2: number = 1;
  let sin2: number = 0;
  let l1: number = s00;
  let l2: number = s11;
  if (Math.abs(s01) > Number.EPSILON * Math.max(1, Math.abs(s00), Math.abs(s11))) {
    const half: number = (s11 - s00) / (2 * s01);
    const slope: number = (half < 0 ? -1 : 1) / (Math.abs(half) + Math.sqrt(half * half + 1));
    cos2 = 1 / Math.sqrt(1 + slope * slope);
    sin2 = slope * cos2;
    l1 = s00 - slope * s01;
    l2 = s11 + slope * s01;
  }
  const e1x: number = cos2 * ux - sin2 * vx;
  const e1y: number = cos2 * uy - sin2 * vy;
  const e1z: number = cos2 * uz - sin2 * vz;
  const e2x: number = sin2 * ux + cos2 * vx;
  const e2y: number = sin2 * uy + cos2 * vy;
  const e2z: number = sin2 * uz + cos2 * vz;

  // Exact Rayleigh quotient for e0 keeps iso consistent with full M scaling.
  const me0x: number = m00 * e0x + m01 * e0y + m02 * e0z;
  const me0y: number = m01 * e0x + m11 * e0y + m12 * e0z;
  const me0z: number = m02 * e0x + m12 * e0y + m22 * e0z;
  const l0: number = e0x * me0x + e0y * me0y + e0z * me0z;

  return {
    values: [l0 * fullScale + shift, l1 * fullScale + shift, l2 * fullScale + shift],
    axes: Float64Array.of(e0x, e1x, e2x, e0y, e1y, e2y, e0z, e1z, e2z),
  };
}

/**
 * Dimensionless relative off-diagonal threshold (`1e-10`). Nearly diagonal tensors return
 * exact diagonal values and identity axes immediately.
 */
const OFF_TOLERANCE: number = 1e-10;

/** The axes along which a symmetric matrix only stretches. */
interface IPrincipal {
  /** How much it stretches along each. */
  readonly values: readonly [number, number, number];

  /** The unit axes as the columns of nine numbers row by row. */
  readonly axes: Float64Array;
}
