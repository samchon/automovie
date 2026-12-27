import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IClearanceGround } from "./IClearanceGround";
import type { IClearancePair } from "./IClearancePair";
import type { IClearancePart } from "./IClearancePart";
import type { IClearanceSolid } from "./IClearanceSolid";
import { placePoint } from "./placePoint";
import { projectCorner } from "./projectCorner";
import { turnDirection } from "./turnDirection";

/**
 * Read how wide the gap of a pair is along one direction at both ends of a span, and
 * give the lesser. The direction is fixed in the link that carries both.
 *
 * As long as every point goes straight, the width along a fixed direction is nowhere
 * less than at the worse end. A flat ground has a furthest point only straight above
 * its face, so a pair with one is read along that direction and no other.
 *
 * @param normal World unit direction from A to B at the end `from`.
 * @param from All places at that end.
 * @param to All places at the other end.
 * @param widths Receives the separate widths for a straight sweep, when requested.
 * @returns Negative infinity where a side has no known points.
 */
export function boundPairWidth(
  { a, b, common }: IClearancePair,
  normal: Float64Array,
  from: Float64Array,
  to: Float64Array,
  scratch: Float64Array,
  widths?: Float64Array,
): number {
  const ground: IClearanceGround | undefined = [...a.solids, ...b.solids].find(
    isGround,
  );
  const steep: number = ground === undefined
    ? 1
    : AutoMovieGeometryMath.hypot(ground.slopeX, 1, ground.slopeZ) * (a.hull === null ? 1 : -1);
  let [x, y, z]: [number, number, number] = ground === undefined
    ? [normal[0]!, normal[1]!, normal[2]!]
    : [-ground.slopeX / steep, 1 / steep, -ground.slopeZ / steep];
  const first: number = between(from);
  if (common >= 0) {
    turnDirection(from, 7 * common, -1, x, y, z, scratch);
    turnDirection(
      to,
      7 * common,
      1,
      scratch[0]!,
      scratch[1]!,
      scratch[2]!,
      scratch,
    );
    [x, y, z] = [scratch[0]!, scratch[1]!, scratch[2]!];
  }
  const last: number = between(to);
  if (widths) {
    widths[0] = first;
    widths[1] = last;
  }
  return Math.min(first, last);

  function between(places: Float64Array): number {
    return -reach(a, places, 1) - reach(b, places, -1);
  }
  /** How far a side reaches along the direction, or against it. */
  function reach(
    { link, hull, solids }: IClearancePart,
    places: Float64Array,
    sign: 1 | -1,
  ): number {
    let most: number = -Infinity;
    if (hull === null) {
      for (const solid of solids) {
        if (
          solid.type !== "ground" ||
          solid.slopeX !== ground?.slopeX ||
          solid.slopeZ !== ground.slopeZ
        )
          return Infinity;
        most = Math.max(most, solid.height / Math.abs(steep));
      }
      return most;
    }
    if (!hull.length) return Infinity;
    for (let at: number = 0; at < hull.length; at += 4) {
      let error: number = 0;
      if (ground) placePoint(places, 7 * link, hull, at, scratch);
      else {
        const scale: number = projectCorner(
          places,
          7 * link,
          7 * a.link,
          hull,
          at,
          scratch,
        );
        // The normal can pass through two more quaternion rotations in the carrier.
        error = 512 * (Number.EPSILON * scale + Number.MIN_VALUE);
      }
      most =
        Math.max(most, sign * (x * scratch[0]! + y * scratch[1]! + z * scratch[2]!) + hull[at + 3]! + error);
    }
    return most;
  }
  function isGround(solid: IClearanceSolid): solid is IClearanceGround {
    return solid.type === "ground";
  }
}
