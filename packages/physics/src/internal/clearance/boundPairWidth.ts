import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type { IAutoMovieRigSolid } from "@automovie/interface";

import type { IClearanceGround } from "./IClearanceGround";
import type { IClearancePair } from "./IClearancePair";
import type { IClearancePart } from "./IClearancePart";
import type { IClearanceSolid } from "./IClearanceSolid";
import type { ITurnedHulls } from "./ITurnedHulls";
import { lowerSum } from "./lowerSum";
import { planeOffset } from "./planeOffset";
import { projectCorner } from "./projectCorner";
import { turnDirection } from "./turnDirection";
import { turnHull } from "./turnHull";
import { upperProduct } from "./upperProduct";
import { upperSum } from "./upperSum";

const ROT_Q: { x: number; y: number; z: number; w: number } = { x: 0, y: 0, z: 0, w: 1 };
const ROT_V: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };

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
  turned?: ITurnedHulls,
): number {
  const ground: IClearanceGround | undefined =
    findGround(a.solids) ?? findGround(b.solids);
  if (ground !== undefined) {
    const groundPart: IClearancePart = a.hull === null ? a : b;
    const solidPart: IClearancePart = a.hull === null ? b : a;
    let plane: IClearanceGround = ground;
    for (const solid of groundPart.solids) {
      if (
        solid.type !== "ground" ||
        solid.slopeX !== ground.slopeX ||
        solid.slopeZ !== ground.slopeZ
      )
        return -Infinity;
      if (solid.height > plane.height) plane = solid;
    }
    // Only the enclosed height is needed, so planeOffset can overwrite
    // the rotated point in the caller's scratch.
    const first: number = groundGap(solidPart, plane, from, scratch, scratch);
    const last: number = groundGap(solidPart, plane, to, scratch, scratch);
    if (widths) {
      widths[0] = first;
      widths[1] = last;
    }
    if (reverseWidths) {
      reverseWidths[0] = first;
      reverseWidths[1] = last;
    }
    return Math.min(first, last);
  }
  let x: number = normal[0]!;
  let y: number = normal[1]!;
  let z: number = normal[2]!;
  const wantReverse: boolean = reverseWidths !== undefined;
  let first: number;
  let firstRev: number = 0;
  if (wantReverse) {
    reachBoth(a, from);
    const aPos: number = scratch[0]!;
    const aNeg: number = scratch[1]!;
    reachBoth(b, from);
    first = -aPos - scratch[1]!;
    firstRev = -aNeg - scratch[0]!;
  } else {
    first = -reach(a, from, 1) - reach(b, from, -1);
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
    x = scratch[0]!;
    y = scratch[1]!;
    z = scratch[2]!;
  }
  let last: number;
  let lastRev: number = 0;
  if (wantReverse) {
    reachBoth(a, to);
    const aPos: number = scratch[0]!;
    const aNeg: number = scratch[1]!;
    reachBoth(b, to);
    last = -aPos - scratch[1]!;
    lastRev = -aNeg - scratch[0]!;
  } else {
    last = -reach(a, to, 1) - reach(b, to, -1);
  }
  if (widths) {
    widths[0] = first;
    widths[1] = last;
  }
  if (reverseWidths) {
    reverseWidths[0] = firstRev;
    reverseWidths[1] = lastRev;
  }
  return Math.min(first, last);

  /** Write how far a side reaches along `+dir` and `-dir` into scratch in one pass. */
  function reachBoth(part: IClearancePart, places: Float64Array): void {
    const { link, hull } = part;
    if (hull === null || !hull.length) {
      scratch[0] = Infinity;
      scratch[1] = Infinity;
      return;
    }
    const box = singleBox(part);
    if (box !== null) {
      boxReachBoth(box, link, 7 * a.link, places, x, y, z, scratch);
      return;
    }
    let pos: number = -Infinity;
    let neg: number = -Infinity;
    const kept: Float64Array | null = turned === undefined ? null : turnHull(turned, places, link, a.link, hull);
    const corner: Float64Array = kept ?? scratch;
    for (let at: number = 0; at < hull.length; at += 4) {
      const base: number = kept === null ? 0 : at;
      const scale: number = kept === null
        ? projectCorner(places, 7 * link, 7 * a.link, hull, at, scratch)
        : kept[at + 3]!;
      // An overflowed corner must not disappear from the two maxima.
      if (!(scale < Infinity)) {
        scratch[0] = Infinity;
        scratch[1] = Infinity;
        return;
      }
      const error: number = 512 * (Number.EPSILON * scale + Number.MIN_VALUE);
      const dot: number = x * corner[base]! + y * corner[base + 1]! + z * corner[base + 2]!;
      const radius = kept === null ? hull[at + 3]! : kept[hull.length + at / 4]!;
      const pad: number = radius + error;
      const p: number = dot + pad;
      const n: number = -dot + pad;
      if (p > pos) pos = p;
      if (n > neg) neg = n;
    }
    scratch[0] = pos;
    scratch[1] = neg;
  }
  /** How far a side reaches along the direction, or against it. */
  function reach(
    part: IClearancePart,
    places: Float64Array,
    sign: 1 | -1,
  ): number {
    const { link, hull } = part;
    let most: number = -Infinity;
    if (hull === null || !hull.length) return Infinity;
    const box = singleBox(part);
    if (box !== null) {
      boxReachBoth(box, link, 7 * a.link, places, x, y, z, scratch);
      return sign === 1 ? scratch[0]! : scratch[1]!;
    }
    const kept: Float64Array | null = turned === undefined ? null : turnHull(turned, places, link, a.link, hull);
    const corner: Float64Array = kept ?? scratch;
    for (let at: number = 0; at < hull.length; at += 4) {
      const base: number = kept === null ? 0 : at;
      const scale: number = kept === null
        ? projectCorner(places, 7 * link, 7 * a.link, hull, at, scratch)
        : kept[at + 3]!;
      // The normal can pass through two more quaternion rotations in the carrier.
      const error: number = 512 * (Number.EPSILON * scale + Number.MIN_VALUE);
      const radius = kept === null ? hull[at + 3]! : kept[hull.length + at / 4]!;
      most =
        Math.max(most, sign * (x * corner[base]! + y * corner[base + 1]! + z * corner[base + 2]!) + radius + error);
    }
    return most;
  }
}

/**
 * Outward-rounded lower bound on separation between a convex part and a world-fixed ground
 * plane, evaluating relative plane offsets before subtracting ground height so large common
 * world elevations (e.g. `Y = 2^54`) cannot erase local offsets.
 */
function groundGap(
  part: IClearancePart,
  plane: Pick<IClearanceGround, "height" | "slopeX" | "slopeZ" | "steep">,
  places: Float64Array,
  scratch: Float64Array,
  bounds: Float64Array,
): number {
  const { link, hull } = part;
  if (hull === null || !hull.length) return -Infinity;
  const atLink: number = 7 * link;
  const box = singleBox(part);
  if (box !== null) {
    const { position, rotation } = box.transform;
    // Rotate unnormalized ground plane normal n = (-sx, 1, -sz) into the box's local frame
    // so Σ halfExtent_i |n · R axis_i| is subtracted before dividing by enclosed ||n||.
    const nX: number = -plane.slopeX;
    const nY: number = 1;
    const nZ: number = -plane.slopeZ;
    turnDirection(places, atLink, -1, nX, nY, nZ, scratch);
    let lx: number = scratch[0]!;
    let ly: number = scratch[1]!;
    let lz: number = scratch[2]!;
    if (rotation.x !== 0 || rotation.y !== 0 || rotation.z !== 0) {
      ROT_Q.x = -rotation.x;
      ROT_Q.y = -rotation.y;
      ROT_Q.z = -rotation.z;
      ROT_Q.w = rotation.w;
      ROT_V.x = lx;
      ROT_V.y = ly;
      ROT_V.z = lz;
      AutoMovieGeometryQuaternion.rotateVectorInto(ROT_Q, ROT_V, ROT_V);
      lx = ROT_V.x;
      ly = ROT_V.y;
      lz = ROT_V.z;
    }
    const { x: hx, y: hy, z: hz } = box.halfExtents;
    const rawSteep: number = plane.steep;
    const steepErr: number =
      plane.slopeX === 0 && plane.slopeZ === 0
        ? 0
        : 4 * (Number.EPSILON * rawSteep + Number.MIN_VALUE);
    const steepLo: number =
      plane.slopeX === 0 && plane.slopeZ === 0
        ? 1
        : Math.max(1, lowerSum(rawSteep, -steepErr));
    const extentScale: number = upperProduct(
      upperSum(upperSum(hx, hy), hz),
      upperSum(rawSteep, steepErr),
    );
    const radiusNumHi: number = upperSum(
      upperSum(
        upperSum(upperProduct(Math.abs(lx), hx), upperProduct(Math.abs(ly), hy)),
        upperProduct(Math.abs(lz), hz),
      ),
      64 * (Number.EPSILON * extentScale + Number.MIN_VALUE),
    );
    planeOffset(plane, places, atLink, position.x, position.y, position.z, scratch, bounds);
    const centerLo: number = bounds[0]!;
    const radiusDistHi: number =
      steepLo === 1
        ? radiusNumHi
        : radiusNumHi === 0
          ? 0
          : AutoMovieGeometryMath.adjacentFloat64(radiusNumHi / steepLo, true);
    return lowerSum(centerLo, -radiusDistHi);
  }
  let least: number = Infinity;
  for (const solid of part.solids) {
    if (solid.type === "convex" && solid.corners.offsets !== undefined) {
      // The turned offsets were rounded, so the solid may reach farther than they do.
      const radius: number = upperSum(solid.corners.radius, solid.corners.turnError ?? 0);
      const centre = solid.corners.origin ?? solid.corners.centre;
      const offsets = solid.corners.corners ?? solid.corners.offsets;
      for (let at: number = 0; at < offsets.length; at += 3) {
        planeOffset(
          plane,
          places,
          atLink,
          centre[0]!,
          centre[1]!,
          centre[2]!,
          scratch,
          bounds,
          offsets[at]!,
          offsets[at + 1]!,
          offsets[at + 2]!,
        );
        const gap: number = lowerSum(bounds[0]!, -radius);
        if (gap < least) least = gap;
      }
    } else if (solid.type === "convex") {
      const { vertices } = solid.corners;
      const radius: number = upperSum(solid.corners.radius, solid.corners.turnError ?? 0);
      for (let at: number = 0; at < vertices.length; at += 3) {
        planeOffset(plane, places, atLink, vertices[at]!, vertices[at + 1]!, vertices[at + 2]!, scratch, bounds);
        const gap: number = lowerSum(bounds[0]!, -radius);
        if (gap < least) least = gap;
      }
    } else if (solid.type === "surface") {
      for (let at: number = 0; at < hull.length; at += 4) {
        planeOffset(plane, places, atLink, hull[at]!, hull[at + 1]!, hull[at + 2]!, scratch, bounds);
        const gap: number = lowerSum(bounds[0]!, -hull[at + 3]!);
        if (gap < least) least = gap;
      }
      return least;
    }
  }
  return least;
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
 * or reading its 8-corner hull array, writing the two supports to scratch.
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
): void {
  const link: number = 7 * linkIndex;
  turnDirection(places, link, -1, x, y, z, scratch);
  let lx: number = scratch[0]!;
  let ly: number = scratch[1]!;
  let lz: number = scratch[2]!;
  const { rotation, position } = box.transform;
  if (rotation.x !== 0 || rotation.y !== 0 || rotation.z !== 0) {
    ROT_Q.x = -rotation.x;
    ROT_Q.y = -rotation.y;
    ROT_Q.z = -rotation.z;
    ROT_Q.w = rotation.w;
    ROT_V.x = lx;
    ROT_V.y = ly;
    ROT_V.z = lz;
    AutoMovieGeometryQuaternion.rotateVectorInto(ROT_Q, ROT_V, ROT_V);
    lx = ROT_V.x;
    ly = ROT_V.y;
    lz = ROT_V.z;
  }
  const { x: hx, y: hy, z: hz } = box.halfExtents;
  const radius: number = Math.abs(lx) * hx + Math.abs(ly) * hy + Math.abs(lz) * hz;
  const dx: number = places[link]! - places[anchor]!;
  const dy: number = places[link + 1]! - places[anchor + 1]!;
  const dz: number = places[link + 2]! - places[anchor + 2]!;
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
  const error: number = 512 * (Number.EPSILON * scale + Number.MIN_VALUE);
  const pad: number = radius + error;
  scratch[0] = centerDot + pad;
  scratch[1] = -centerDot + pad;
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
