import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type { IAutoMovieRigSolid } from "@automovie/interface";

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
    part: IClearancePart,
    places: Float64Array,
  ): readonly [number, number] {
    const { link, hull } = part;
    if (hull === null || !hull.length) return [Infinity, Infinity];
    const box = singleBox(part);
    if (box !== null) return boxReachBoth(box, link, 7 * a.link, places, x, y, z, scratch, false);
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
    part: IClearancePart,
    places: Float64Array,
    sign: 1 | -1,
  ): number {
    const { link, hull, solids } = part;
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
    const box = singleBox(part);
    if (box !== null) {
      const [pos, neg] = boxReachBoth(box, link, 7 * a.link, places, x, y, z, scratch, ground !== undefined);
      return sign === 1 ? pos : neg;
    }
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

type IBoxSolid = Extract<IAutoMovieRigSolid, { readonly kind: "box" }>;

function singleBox({ solids }: IClearancePart): IBoxSolid | null {
  const own = solids[0];
  if (solids.length !== 1 || own?.type !== "convex" || own.solid.kind !== "box")
    return null;
  const { x, y, z } = own.solid.halfExtents;
  return x >= 0 && y >= 0 && z >= 0 ? own.solid : null;
}

/**
 * Closed-form support of a single-solid box along `+d` and `-d` without projecting
 * or reading its 8-corner hull array.
 */
function boxReachBoth(
  box: IBoxSolid,
  linkIndex: number,
  anchor: number,
  places: Float64Array,
  x: number,
  y: number,
  z: number,
  scratch: Float64Array,
  groundMode: boolean,
): readonly [number, number] {
  const link: number = 7 * linkIndex;
  turnDirection(places, link, -1, x, y, z, scratch);
  let lx: number = scratch[0]!;
  let ly: number = scratch[1]!;
  let lz: number = scratch[2]!;
  const { rotation, position } = box.transform;
  if (rotation.x !== 0 || rotation.y !== 0 || rotation.z !== 0) {
    const r = AutoMovieGeometryQuaternion.rotateVector(
      { x: -rotation.x, y: -rotation.y, z: -rotation.z, w: rotation.w },
      { x: lx, y: ly, z: lz },
    );
    lx = r.x; ly = r.y; lz = r.z;
  }
  const { x: hx, y: hy, z: hz } = box.halfExtents;
  const radius: number = Math.abs(lx) * hx + Math.abs(ly) * hy + Math.abs(lz) * hz;
  const dx: number = groundMode ? places[link]! : places[link]! - places[anchor]!;
  const dy: number = groundMode ? places[link + 1]! : places[link + 1]! - places[anchor + 1]!;
  const dz: number = groundMode ? places[link + 2]! : places[link + 2]! - places[anchor + 2]!;
  let cx: number = dx;
  let cy: number = dy;
  let cz: number = dz;
  if (position.x !== 0 || position.y !== 0 || position.z !== 0) {
    turnDirection(places, link, 1, position.x, position.y, position.z, scratch);
    cx += scratch[0]!;
    cy += scratch[1]!;
    cz += scratch[2]!;
  }
  const centerDot: number = x * cx + y * cy + z * cz;
  const scale: number =
    Math.abs(dx) + Math.abs(dy) + Math.abs(dz) +
    Math.abs(position.x) + Math.abs(position.y) + Math.abs(position.z) +
    2 * (hx + hy + hz);
  const error: number = (groundMode ? 64 : 512) * (Number.EPSILON * scale + Number.MIN_VALUE);
  const pad: number = radius + error;
  return [centerDot + pad, -centerDot + pad];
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
