import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Share of its inertia that a line of points gets about itself, so that it has a turn. */
const LEAST: number = 1 / 1_073_741_824;

/**
 * Take from the speeds of a piece of matter the share that its own damping loses in a step.
 *
 * Only what is no movement of the piece as a whole is lost, so its fall and its swing stay.
 *
 * @param damping Share of a speed that is lost in a second.
 * @param points The points that hang together.
 * @param led Whether each point is led. Such a point counts and keeps its speed.
 */
export function dampPoints(
  damping: number,
  points: readonly number[],
  masses: Float64Array,
  led: readonly boolean[],
  places: Float64Array,
  speeds: Float64Array,
  length: number,
): void {
  if (damping === 0) return;
  let mass: number = 0;
  let cx: number = 0;
  let cy: number = 0;
  let cz: number = 0;
  let mx: number = 0;
  let my: number = 0;
  let mz: number = 0;
  for (let i: number = 0; i < points.length; ++i) {
    const point: number = points[i]!;
    const m: number = masses[point]!;
    const p3: number = 3 * point;
    mass += m;
    cx += m * places[p3]!;
    cy += m * places[p3 + 1]!;
    cz += m * places[p3 + 2]!;
    mx += m * speeds[p3]!;
    my += m * speeds[p3 + 1]!;
    mz += m * speeds[p3 + 2]!;
  }
  const invMass: number = 1 / mass;
  cx *= invMass;
  cy *= invMass;
  cz *= invMass;
  mx *= invMass;
  my *= invMass;
  mz *= invMass;

  // Symmetric 3x3 inertia tensor (xx, yy, zz, xy, xz, yz) and angular momentum (tx, ty, tz).
  let ixx: number = 0;
  let iyy: number = 0;
  let izz: number = 0;
  let ixy: number = 0;
  let ixz: number = 0;
  let iyz: number = 0;
  let tx: number = 0;
  let ty: number = 0;
  let tz: number = 0;
  for (let i: number = 0; i < points.length; ++i) {
    const point: number = points[i]!;
    const own: number = masses[point]!;
    const p3: number = 3 * point;
    const x: number = places[p3]! - cx;
    const y: number = places[p3 + 1]! - cy;
    const z: number = places[p3 + 2]! - cz;
    const u: number = speeds[p3]! - mx;
    const v: number = speeds[p3 + 1]! - my;
    const w: number = speeds[p3 + 2]! - mz;
    const x2: number = x * x;
    const y2: number = y * y;
    const z2: number = z * z;
    ixx += own * (y2 + z2);
    iyy += own * (x2 + z2);
    izz += own * (x2 + y2);
    ixy -= own * x * y;
    ixz -= own * x * z;
    iyz -= own * y * z;
    tx += own * (y * w - z * v);
    ty += own * (z * u - x * w);
    tz += own * (x * v - y * u);
  }
  const least: number = LEAST * (ixx + iyy + izz);
  ixx += least;
  iyy += least;
  izz += least;

  // Closed-form 3x3 symmetric inverse by cofactors (zero allocations).
  const c00: number = iyy * izz - iyz * iyz;
  const c01: number = iyz * ixz - ixy * izz;
  const c02: number = ixy * iyz - iyy * ixz;
  const c11: number = ixx * izz - ixz * ixz;
  const c12: number = ixy * ixz - ixx * iyz;
  const c22: number = ixx * iyy - ixy * ixy;
  const det: number = ixx * c00 + ixy * c01 + ixz * c02;
  const invDet: number = 1 / det;
  const a: number = (c00 * tx + c01 * ty + c02 * tz) * invDet;
  const b: number = (c01 * tx + c11 * ty + c12 * tz) * invDet;
  const c: number = (c02 * tx + c12 * ty + c22 * tz) * invDet;

  const kept: number = AutoMovieGeometryMath.pow(1 - damping, length);
  for (let i: number = 0; i < points.length; ++i) {
    const point: number = points[i]!;
    if (led[point]) continue;
    const p3: number = 3 * point;
    const x: number = places[p3]! - cx;
    const y: number = places[p3 + 1]! - cy;
    const z: number = places[p3 + 2]! - cz;
    const wx: number = mx + b * z - c * y;
    const wy: number = my + c * x - a * z;
    const wz: number = mz + a * y - b * x;
    speeds[p3] = wx + kept * (speeds[p3]! - wx);
    speeds[p3 + 1] = wy + kept * (speeds[p3 + 1]! - wy);
    speeds[p3 + 2] = wz + kept * (speeds[p3 + 2]! - wz);
  }
}
