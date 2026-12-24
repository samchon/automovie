import { AutoMovieGeometrySegmentGeometryOperations } from "@automovie/geometry";

import type { ISoftCordBuffers } from "./ISoftCordBuffers";

const closestPackedSegments = AutoMovieGeometrySegmentGeometryOperations.closestPackedSegments;

/**
 * Prepare the projection of one pair of segments apart, with friction between
 * them; it returns whether they were in contact.
 */
export function prepareSeparateSoftCordSegments(
  reach: number,
  friction: number,
): (moment: ISoftCordBuffers, a: number, b: number) => boolean {
  const shares: Float64Array = new Float64Array(2);
  // Conservative axis-aligned separation margin accounting for interpolation
  // roundoff when rejecting pairs strictly farther apart than `reach`.
  const reachBound: number = reach * (1 + 4 * Number.EPSILON);
  return (moment: ISoftCordBuffers, a: number, b: number): boolean => {
    const { predicted, position, inverseMass }: typeof moment = moment;
    const a0: number = a * 3;
    const a1: number = a0 + 3;
    const b0: number = b * 3;
    const b1: number = b0 + 3;
    const ax0: number = predicted[a0]!;
    const ax1: number = predicted[a1]!;
    const bx0: number = predicted[b0]!;
    const bx1: number = predicted[b1]!;
    const aMinX: number = ax0 < ax1 ? ax0 : ax1;
    const aMaxX: number = ax0 > ax1 ? ax0 : ax1;
    const bMinX: number = bx0 < bx1 ? bx0 : bx1;
    const bMaxX: number = bx0 > bx1 ? bx0 : bx1;
    if (bMinX - aMaxX > reachBound || aMinX - bMaxX > reachBound) return false;
    const ay0: number = predicted[a0 + 1]!;
    const ay1: number = predicted[a1 + 1]!;
    const by0: number = predicted[b0 + 1]!;
    const by1: number = predicted[b1 + 1]!;
    const aMinY: number = ay0 < ay1 ? ay0 : ay1;
    const aMaxY: number = ay0 > ay1 ? ay0 : ay1;
    const bMinY: number = by0 < by1 ? by0 : by1;
    const bMaxY: number = by0 > by1 ? by0 : by1;
    if (bMinY - aMaxY > reachBound || aMinY - bMaxY > reachBound) return false;
    const az0: number = predicted[a0 + 2]!;
    const az1: number = predicted[a1 + 2]!;
    const bz0: number = predicted[b0 + 2]!;
    const bz1: number = predicted[b1 + 2]!;
    const aMinZ: number = az0 < az1 ? az0 : az1;
    const aMaxZ: number = az0 > az1 ? az0 : az1;
    const bMinZ: number = bz0 < bz1 ? bz0 : bz1;
    const bMaxZ: number = bz0 > bz1 ? bz0 : bz1;
    if (bMinZ - aMaxZ > reachBound || aMinZ - bMaxZ > reachBound) return false;
    closestPackedSegments(predicted, a0, a1, predicted, b0, b1, shares);
    const s: number = shares[0]!;
    const t: number = shares[1]!;
    const restS: number = 1 - s;
    const restT: number = 1 - t;
    const dx: number = ax0 * restS + ax1 * s - (bx0 * restT + bx1 * t);
    const dy: number = ay0 * restS + ay1 * s - (by0 * restT + by1 * t);
    const dz: number = az0 * restS + az1 * s - (bz0 * restT + bz1 * t);
    if (Math.abs(dx) >= reach || Math.abs(dy) >= reach || Math.abs(dz) >= reach)
      return false;
    const length: number = hypot3(dx, dy, dz);
    if (length >= reach || length === 0) return false;
    const nx: number = dx / length;
    const ny: number = dy / length;
    const nz: number = dz / length;

    // The four particles with their gradient weights along n.
    const w0: number = restS;
    const w1: number = s;
    const w2: number = -restT;
    const w3: number = -t;
    const m0: number = inverseMass[a]!;
    const m1: number = inverseMass[a + 1]!;
    const m2: number = inverseMass[b]!;
    const m3: number = inverseMass[b + 1]!;
    const denominator: number =
      m0 * w0 * w0 + m1 * w1 * w1 + m2 * w2 * w2 + m3 * w3 * w3;
    if (denominator === 0) return true;
    const depth: number = reach - length;
    const normal: number = depth / denominator;
    const c0: number = m0 * w0 * normal;
    const c1: number = m1 * w1 * normal;
    const c2: number = m2 * w2 * normal;
    const c3: number = m3 * w3 * normal;
    predicted[a0]! += c0 * nx;
    predicted[a0 + 1]! += c0 * ny;
    predicted[a0 + 2]! += c0 * nz;
    predicted[a1]! += c1 * nx;
    predicted[a1 + 1]! += c1 * ny;
    predicted[a1 + 2]! += c1 * nz;
    predicted[b0]! += c2 * nx;
    predicted[b0 + 1]! += c2 * ny;
    predicted[b0 + 2]! += c2 * nz;
    predicted[b1]! += c3 * nx;
    predicted[b1 + 1]! += c3 * ny;
    predicted[b1 + 2]! += c3 * nz;

    // Coulomb friction on the closest points' relative tangential travel.
    const tx: number =
      predicted[a0]! * restS + predicted[a1]! * s -
      (position[a0]! * restS + position[a1]! * s) -
      (predicted[b0]! * restT + predicted[b1]! * t -
        (position[b0]! * restT + position[b1]! * t));
    const ty: number =
      predicted[a0 + 1]! * restS + predicted[a1 + 1]! * s -
      (position[a0 + 1]! * restS + position[a1 + 1]! * s) -
      (predicted[b0 + 1]! * restT + predicted[b1 + 1]! * t -
        (position[b0 + 1]! * restT + position[b1 + 1]! * t));
    const tz: number =
      predicted[a0 + 2]! * restS + predicted[a1 + 2]! * s -
      (position[a0 + 2]! * restS + position[a1 + 2]! * s) -
      (predicted[b0 + 2]! * restT + predicted[b1 + 2]! * t -
        (position[b0 + 2]! * restT + position[b1 + 2]! * t));
    const along: number = tx * nx + ty * ny + tz * nz;
    const sx: number = tx - along * nx;
    const sy: number = ty - along * ny;
    const sz: number = tz - along * nz;
    const slide: number = hypot3(sx, sy, sz);
    if (slide === 0) return true;
    const keep: number =
      slide < friction * depth ? 1 : Math.min((friction * depth) / slide, 1);
    const f0: number = (m0 * w0 * keep) / denominator;
    const f1: number = (m1 * w1 * keep) / denominator;
    const f2: number = (m2 * w2 * keep) / denominator;
    const f3: number = (m3 * w3 * keep) / denominator;
    predicted[a0]! -= f0 * sx;
    predicted[a0 + 1]! -= f0 * sy;
    predicted[a0 + 2]! -= f0 * sz;
    predicted[a1]! -= f1 * sx;
    predicted[a1 + 1]! -= f1 * sy;
    predicted[a1 + 2]! -= f1 * sz;
    predicted[b0]! -= f2 * sx;
    predicted[b0 + 1]! -= f2 * sy;
    predicted[b0 + 2]! -= f2 * sz;
    predicted[b1]! -= f3 * sx;
    predicted[b1 + 1]! -= f3 * sy;
    predicted[b1 + 2]! -= f3 * sz;
    return true;
  };
}

function hypot3(x: number, y: number, z: number): number {
  const ax: number = Math.abs(x);
  const ay: number = Math.abs(y);
  const az: number = Math.abs(z);
  const peak: number = ax > ay ? (ax > az ? ax : az) : (ay > az ? ay : az);
  if (peak < 1e150 && peak > 1e-150) {
    return Math.sqrt(ax * ax + ay * ay + az * az);
  }
  if (peak === 0) return 0;
  const rx: number = ax / peak;
  const ry: number = ay / peak;
  const rz: number = az / peak;
  return peak * Math.sqrt(rx * rx + ry * ry + rz * rz);
}
