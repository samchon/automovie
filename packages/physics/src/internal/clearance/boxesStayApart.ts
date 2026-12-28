import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";

import type { IClearancePair } from "./IClearancePair";
import type { IClearancePart } from "./IClearancePart";
import { boundPairWidth } from "./boundPairWidth";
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
      direction[0] = x / length;
      direction[1] = y / length;
      direction[2] = z / length;
      boundPairWidth(pair, direction, from, to, scratch, widths, reverseWidths);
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
