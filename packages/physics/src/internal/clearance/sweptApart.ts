import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IClearancePart } from "./IClearancePart";

/**
 * Prepare a test for an apart query at its endpoint cutoff in metres.
 *
 * The cutoff already includes the travel of both parts about their common
 * carrier, including all their turns. On an axis fixed by both attitudes
 * the prepared hull coordinates apply directly. Use only rigid convex
 * parts, so refitting a surface can never invalidate this test.
 *
 * @reference [Bullet](https://github.com/bulletphysics/bullet3/blob/master/src/BulletCollision/CollisionShapes/btCollisionShape.cpp)
 *   broadphase expansion by translational and angular travel.
 */
export function sweptApart(
  links: number,
): (a: IClearancePart, b: IClearancePart, places: Float64Array, cutoff: number) => boolean {
  // Each link has one rigid part at the slack of this proof. Distant
  // balls and overlapping origins never need its projected widths.
  let widths: Float64Array | undefined;
  return (a, b, places, cutoff) => {
    if (cutoff >= Number.MAX_VALUE || (a.span === 0 && b.span === 0) ||
        a.projectionError === undefined || b.projectionError === undefined) return false;
    const i: number = 7 * a.link;
    const j: number = 7 * b.link;
    for (let axis: number = 0; axis < 3; ++axis) {
      // Subtract the two origins first to preserve a common translation.
      const distance: number = Math.abs(places[i + axis]! - places[j + axis]!);
      if (distance > cutoff && distance <= Number.MAX_VALUE) {
        const u: number = 3 + (axis + 1) % 3;
        const v: number = 3 + (axis + 2) % 3;
        if (places[i + u] !== 0 || places[i + v] !== 0 ||
            places[j + u] !== 0 || places[j + v] !== 0) continue;
        const left: number = reach(a, axis);
        if (left >= distance) continue;
        const right: number = reach(b, axis);
        if (right >= distance) continue;
        const width: number = up(up(left + right) + up(cutoff));
        if (AutoMovieGeometryMath.adjacentFloat64(distance, false) > width) return true;
      }
    }
    return false;
  };

  function reach(part: IClearancePart, axis: number): number {
    const slot: number = 3 * part.link + axis;
    widths ??= new Float64Array(3 * links);
    if (widths[slot] === 0) project(part, widths);
    return widths[slot]!;
  }
}

/** Read each grown corner once, even across pairs separated on different axes. */
function project(part: IClearancePart, widths: Float64Array): void {
  const slot: number = 3 * part.link;
  widths.fill(Infinity, slot, slot + 3);
  const hull: Float64Array | null = part.hull;
  if (hull === null || hull.length === 0) return;
  const error: number = part.projectionError!;
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  for (let at: number = 0; at < hull.length; at += 4) {
    const radius: number = hull[at + 3]!;
    x = Math.max(x, Math.abs(hull[at]!) + radius);
    y = Math.max(y, Math.abs(hull[at + 1]!) + radius);
    z = Math.max(z, Math.abs(hull[at + 2]!) + radius);
  }
  widths[slot] = up(up(x) + error);
  widths[slot + 1] = up(up(y) + error);
  widths[slot + 2] = up(up(z) + error);
}

function up(value: number): number {
  return value >= Number.MAX_VALUE ? Infinity : AutoMovieGeometryMath.adjacentFloat64(value, true);
}
