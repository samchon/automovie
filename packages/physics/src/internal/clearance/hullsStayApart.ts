import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IClearancePair } from "./IClearancePair";
import type { IClearancePart } from "./IClearancePart";
import type { ITurnedHulls } from "./ITurnedHulls";
import { boundPairWidth } from "./boundPairWidth";
import { lowerSum } from "./lowerSum";
import { turnDirection } from "./turnDirection";
import { upperDiv } from "./upperDiv";
import { upperHypot3 } from "./upperHypot3";
import { upperSum } from "./upperSum";

/**
 * Intersect possible times of approach for hulls whose points leave their
 * straight ways in the common carrier by at most `deviation` metres. The
 * minimum of the affine point separations on a fixed axis lies above the
 * chord of the two endpoint minima, and the real ways lie that close to them.
 *
 * The second witness was read in reverse time. Try both witnesses before
 * selecting a face of each core and a pair of edges. These axes can reject
 * a span, never certify a collision. A surviving span still needs the walk.
 *
 * @reference D. Eberly, Geometric Tools, Method of Separating Axes, moving objects.
 */
export function hullsStayApart(
  pair: IClearancePair,
  from: Float64Array,
  to: Float64Array,
  slack: number,
  first: Float64Array,
  last: Float64Array,
  forward: Float64Array,
  backward: Float64Array,
  direction: Float64Array,
  scratch: Float64Array,
  turned?: ITurnedHulls,
  deviation: number = 0,
): boolean {
  const { a, b } = pair;
  if (a.projectionError === undefined || b.projectionError === undefined) return false;
  const error = upperSum(upperSum(a.projectionError, b.projectionError), deviation);
  const need = upperSum(Math.max(0, upperSum(pair.gap, -slack)), error);
  let low = 0;
  let high = 1;
  if (clip(forward[0]!, forward[1]!) || clip(backward[1]!, backward[0]!)) return true;

  // A face close to the witness and an edge perpendicular to it are
  // candidates only. Every projection still reads the complete hull.
  if (select(a, from, first, false) && test(direction[0]!, direction[1]!, direction[2]!)) return true;
  if (select(b, to, last, false) && test(direction[0]!, direction[1]!, direction[2]!)) return true;
  if (!select(a, from, first, true)) return false;
  const x = direction[0]!, y = direction[1]!, z = direction[2]!;
  if (!select(b, to, last, true)) return false;
  return test(
    y * direction[2]! - z * direction[1]!,
    z * direction[0]! - x * direction[2]!,
    x * direction[1]! - y * direction[0]!,
  );

  function select(
    part: IClearancePart, pose: Float64Array, normal: Float64Array, edge: boolean,
  ): boolean {
    const link = 7 * part.link;
    turnDirection(pose, link, -1, normal[0]!, normal[1]!, normal[2]!, scratch);
    let best = -Infinity;
    for (const solid of part.solids) {
      if (solid.type !== "convex") continue;
      const data = edge ? solid.corners.edges : solid.corners.faces;
      for (let i = edge ? 3 : 0; i < data.length; i += edge ? 15 : 4) {
        const dot = Math.abs(scratch[0]! * data[i]! + scratch[1]! * data[i + 1]! +
          scratch[2]! * data[i + 2]!);
        const score = edge ? -dot : dot;
        if (score <= best) continue;
        best = score;
        direction[0] = data[i]!;
        direction[1] = data[i + 1]!;
        direction[2] = data[i + 2]!;
      }
    }
    if (best === -Infinity) return false;
    turnDirection(from, link, 1, direction[0]!, direction[1]!, direction[2]!, direction);
    return true;
  }

  function test(dx: number, dy: number, dz: number): boolean {
    const length = upperHypot3(dx, dy, dz);
    if (!(length > 0 && length < Infinity)) return false;
    // Round each absolute component down so the axis cannot magnify a gap.
    direction[0] = component(dx, length);
    direction[1] = component(dy, length);
    direction[2] = component(dz, length);
    boundPairWidth(pair, direction, from, to, scratch, forward, backward, turned);
    return clip(forward[0]!, forward[1]!) || clip(backward[0]!, backward[1]!);
  }

  function clip(before: number, after: number): boolean {
    const start = lowerSum(before, -need);
    const end = lowerSum(after, -need);
    if (!(Math.abs(start) < Infinity && Math.abs(end) < Infinity)) return false;
    if (start >= 0 && end >= 0) return true;
    if (start > 0) {
      const span = upperSum(start, -end);
      const fraction = start / span;
      if (fraction > 0)
        low = Math.max(low, AutoMovieGeometryMath.adjacentFloat64(fraction, false));
    } else if (end > 0) {
      high = Math.min(high, upperDiv(-start, lowerSum(end, -start)));
    }
    return low > high;
  }
}

function component(value: number, length: number): number {
  const ratio = Math.abs(value) / length;
  return ratio > 0 ? Math.sign(value) * AutoMovieGeometryMath.adjacentFloat64(ratio, false) : 0;
}
