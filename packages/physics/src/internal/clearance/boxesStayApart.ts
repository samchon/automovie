import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";

import type { IClearancePair } from "./IClearancePair";
import type { IClearancePart } from "./IClearancePart";
import { projectCorner } from "./projectCorner";
import { turnDirection } from "./turnDirection";

/**
 * Intersect the times when translating boxes can overlap on each separating axis.
 *
 * A fixed direction in the carrier gives an affine signed gap between two supports.
 * Where this exceeds the required distance the boxes cannot breach it. Each direction
 * leaves at most one interval. No time left proves the distance, but a time left need
 * not mean a breach, in particular for a positive gap at a corner.
 *
 * @param need Metres to prove after allowing the slack.
 */
export function boxesStayApart(
  pair: IClearancePair,
  from: Float64Array,
  to: Float64Array,
  need: number,
  direction: Float64Array,
  scratch: Float64Array,
): boolean {
  const a = axes(pair.a);
  if (!a) return false;
  const b = axes(pair.b);
  if (!b) return false;
  const hullA: Float64Array | null = pair.a.hull;
  const hullB: Float64Array | null = pair.b.hull;
  if (hullA === null || !hullA.length || hullB === null || !hullB.length)
    return false;
  const linkA: number = 7 * pair.a.link;
  const linkB: number = 7 * pair.b.link;
  const common: number = pair.common;
  // Pre-project all box hull corners once per endpoint so up to 15 SAT axes only take dot products.
  const aFrom: Float64Array = projectHull(hullA, linkA, linkA, from, scratch);
  const bFrom: Float64Array = projectHull(hullB, linkB, linkA, from, scratch);
  const aTo: Float64Array = projectHull(hullA, linkA, linkA, to, scratch);
  const bTo: Float64Array = projectHull(hullB, linkB, linkA, to, scratch);
  const widths = new Float64Array(2);
  const reverseWidths = new Float64Array(2);
  let low: number = 0, high: number = 1;
  for (const own of [a, b])
    for (const axis of own) if (clip(axis[0]!, axis[1]!, axis[2]!)) return true;
  for (const u of a)
    for (const v of b)
      if (clip(
        u[1]! * v[2]! - u[2]! * v[1]!,
        u[2]! * v[0]! - u[0]! * v[2]!,
        u[0]! * v[1]! - u[1]! * v[0]!,
      )) return true;
  return false;

  function axes(
    { link, solids }: IClearancePart,
  ): readonly Float64Array[] | null {
    const solid = solids[0]?.solid;
    if (solids.length !== 1 || solid?.kind !== "box") return null;
    return [0, 1, 2].map((axis) => {
      const { x, y, z } = AutoMovieGeometryQuaternion.rotateVector(
        solid.transform.rotation,
        {
          x: axis === 0 ? 1 : 0,
          y: axis === 1 ? 1 : 0,
          z: axis === 2 ? 1 : 0,
        },
      );
      const out = new Float64Array(3);
      turnDirection(from, 7 * link, 1, x, y, z, out);
      return out;
    });
  }

  function clip(x: number, y: number, z: number): boolean {
    const length = AutoMovieGeometryMath.hypot(x, y, z);
    if (length > 0) {
      let dx: number = x / length;
      let dy: number = y / length;
      let dz: number = z / length;
      direction[0] = dx;
      direction[1] = dy;
      direction[2] = dz;
      const [firstPos, firstRev] = betweenBoth(aFrom, bFrom, dx, dy, dz);
      if (common >= 0) {
        turnDirection(from, 7 * common, -1, dx, dy, dz, scratch);
        turnDirection(
          to,
          7 * common,
          1,
          scratch[0]!,
          scratch[1]!,
          scratch[2]!,
          scratch,
        );
        dx = scratch[0]!;
        dy = scratch[1]!;
        dz = scratch[2]!;
      }
      const [lastPos, lastRev] = betweenBoth(aTo, bTo, dx, dy, dz);
      widths[0] = firstPos;
      widths[1] = lastPos;
      reverseWidths[0] = firstRev;
      reverseWidths[1] = lastRev;
      for (const pairWidths of [widths, reverseWidths]) {
        const start = pairWidths[0]! - need;
        const end = pairWidths[1]! - need;
        // Width minus need can overflow to ±Infinity on unbounded grounds; skip axis before subtracting.
        if (
          AutoMovieGeometryMath.overflowsBinary64(start) ||
          AutoMovieGeometryMath.overflowsBinary64(end)
        )
          continue;
        if (start >= 0 && end >= 0) return true;
        // Opposite-sign large endpoints can overflow start - end before division.
        if (AutoMovieGeometryMath.overflowsBinary64(start - end)) continue;
        if (start === end) continue;
        // Expand the overlap for the rounded difference and ratio.
        if (start > 0)
          low = Math.max(low, start / (start - end) - 4 * Number.EPSILON);
        if (end > 0)
          high = Math.min(high, start / (start - end) + 4 * Number.EPSILON);
        if (low > high) return true;
      }
    }
    return false;
  }
}

/** Pre-project hull corners and store `[x, y, z, pad]` per corner for O(1) dot-product queries. */
function projectHull(
  hull: Float64Array,
  link: number,
  anchor: number,
  places: Float64Array,
  scratch: Float64Array,
): Float64Array {
  const out: Float64Array = new Float64Array(hull.length);
  for (let at: number = 0; at < hull.length; at += 4) {
    const scale: number = projectCorner(places, link, anchor, hull, at, scratch);
    const error: number = 512 * (Number.EPSILON * scale + Number.MIN_VALUE);
    out[at] = scratch[0]!;
    out[at + 1] = scratch[1]!;
    out[at + 2] = scratch[2]!;
    out[at + 3] = hull[at + 3]! + error;
  }
  return out;
}

/** Support gap along `+d` and `-d` from pre-projected `[x, y, z, pad]` corner arrays. */
function betweenBoth(
  a: Float64Array,
  b: Float64Array,
  x: number,
  y: number,
  z: number,
): readonly [number, number] {
  let aPos: number = -Infinity;
  let aNeg: number = -Infinity;
  for (let at: number = 0; at < a.length; at += 4) {
    const dot: number = x * a[at]! + y * a[at + 1]! + z * a[at + 2]!;
    const pad: number = a[at + 3]!;
    const p: number = dot + pad;
    const n: number = -dot + pad;
    if (p > aPos) aPos = p;
    if (n > aNeg) aNeg = n;
  }
  let bPos: number = -Infinity;
  let bNeg: number = -Infinity;
  for (let at: number = 0; at < b.length; at += 4) {
    const dot: number = x * b[at]! + y * b[at + 1]! + z * b[at + 2]!;
    const pad: number = b[at + 3]!;
    const p: number = dot + pad;
    const n: number = -dot + pad;
    if (p > bPos) bPos = p;
    if (n > bNeg) bNeg = n;
  }
  return [-aPos - bNeg, -aNeg - bPos];
}
