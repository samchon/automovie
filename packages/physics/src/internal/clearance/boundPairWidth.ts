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
 * @param reverseWidths When supplied for non-ground pairs, receives the widths along `-normal`
 *   in the same corner projection pass.
 * @returns Negative infinity where a side has no known points.
 */
export function boundPairWidth(
  { a, b, common }: IClearancePair,
  normal: Float64Array,
  from: Float64Array,
  to: Float64Array,
  scratch: Float64Array,
  widths?: Float64Array,
  reverseWidths?: Float64Array,
): number {
  const ground: IClearanceGround | undefined =
    findGround(a.solids) ?? findGround(b.solids);
  const steep: number = ground === undefined
    ? 1
    : AutoMovieGeometryMath.hypot(ground.slopeX, 1, ground.slopeZ) * (a.hull === null ? 1 : -1);
  let [x, y, z]: [number, number, number] = ground === undefined
    ? [normal[0]!, normal[1]!, normal[2]!]
    : [-ground.slopeX / steep, 1 / steep, -ground.slopeZ / steep];
  const wantReverse: boolean = reverseWidths !== undefined && ground === undefined;
  let first: number;
  let firstRev: number = 0;
  if (wantReverse) {
    const [f, r] = betweenBoth(from);
    first = f;
    firstRev = r;
  } else {
    first = between(from);
  }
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
  let last: number;
  let lastRev: number = 0;
  if (wantReverse) {
    const [f, r] = betweenBoth(to);
    last = f;
    lastRev = r;
  } else {
    last = between(to);
  }
  if (widths) {
    widths[0] = first;
    widths[1] = last;
  }
  if (reverseWidths) {
    if (wantReverse) {
      reverseWidths[0] = firstRev;
      reverseWidths[1] = lastRev;
    } else {
      reverseWidths[0] = first;
      reverseWidths[1] = last;
    }
  }
  return Math.min(first, last);

  function between(places: Float64Array): number {
    return -reach(a, places, 1) - reach(b, places, -1);
  }
  function betweenBoth(places: Float64Array): readonly [number, number] {
    const [aPos, aNeg] = reachBoth(a, places);
    const [bPos, bNeg] = reachBoth(b, places);
    return [-aPos - bNeg, -aNeg - bPos];
  }
  /** How far a side reaches along `+dir` and `-dir` in a single corner pass. */
  function reachBoth(
    { link, hull }: IClearancePart,
    places: Float64Array,
  ): readonly [number, number] {
    if (hull === null || !hull.length) return [Infinity, Infinity];
    let pos: number = -Infinity;
    let neg: number = -Infinity;
    for (let at: number = 0; at < hull.length; at += 4) {
      const scale: number = projectCorner(
        places,
        7 * link,
        7 * a.link,
        hull,
        at,
        scratch,
      );
      const error: number = 512 * (Number.EPSILON * scale + Number.MIN_VALUE);
      const dot: number = x * scratch[0]! + y * scratch[1]! + z * scratch[2]!;
      const pad: number = hull[at + 3]! + error;
      const p: number = dot + pad;
      const n: number = -dot + pad;
      if (p > pos) pos = p;
      if (n > neg) neg = n;
    }
    return [pos, neg];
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
}

function findGround(
  solids: readonly IClearanceSolid[],
): IClearanceGround | undefined {
  for (let i: number = 0; i < solids.length; ++i) {
    const solid: IClearanceSolid = solids[i]!;
    if (solid.type === "ground") return solid;
  }
  return undefined;
}
