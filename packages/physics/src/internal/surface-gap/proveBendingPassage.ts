import {
  type AutoMovieGeometrySpatialSearchOperations,
  AutoMovieGeometrySurfaceTreeOperations,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { isCornerApartFromFace } from "../continuous-contact/isCornerApartFromFace";
import { isEdgeApartFromEdge } from "../continuous-contact/isEdgeApartFromEdge";
import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";
import { doCrossingBoxesMeet } from "../surface-crossing/doCrossingBoxesMeet";
import type { IGapSweep } from "./IGapSweep";
import type { IGapWay } from "./IGapWay";

/**
 * Prove that two surfaces of which one bends do not meet on their ways.
 *
 * Each triangle is held by the box of its corners at both ends. Where two of these boxes meet,
 * the corners of each triangle are proven to keep off the other face, and each edge off each
 * other edge. What a turning surface leaves the straight way by, and the errors of the places,
 * are added to the distance that they keep.
 */
export function proveBendingPassage(a: IGapWay, b: IGapWay): boolean {
  const arcA: number | null = a.arc();
  const arcB: number | null = b.arc();
  if (arcA === null || arcB === null) return false;
  const least: number = a.unsure + b.unsure + arcA + arcB;
  if (!doCrossingBoxesMeet(boxWay(a.slots, least), boxWay(b.slots, 0))) return true;
  const one: IGapSweep = a.sweep();
  const other: IGapSweep = b.sweep();
  return AutoMovieGeometrySurfaceTreeOperations.visitRayHierarchyPairs(
    one.boxes,
    other.boxes,
    least,
    (k: number, l: number): boolean =>
      isTriangleApart(
        [readCorners(one.from, k), readCorners(one.to, k)],
        [readCorners(other.from, l), readCorners(other.to, l)],
        least,
      ),
  );
}

type Corners = readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];

/** The box of a surface at both ends, wider by some metres. */
function boxWay([from, to]: readonly [ICrossingSlot, ICrossingSlot], more: number): Float64Array {
  return from.box.map((value: number, i: number): number =>
    i < 3 ? Math.min(value, to.box[i]!) - more : Math.max(value, to.box[i]!) + more,
  );
}

function readCorners(
  { corner }: AutoMovieGeometrySpatialSearchOperations.IRayHierarchy,
  triangle: number,
): Corners {
  const at = (i: number): IAutoMovieVector3 => ({
    x: corner[9 * triangle + i]!,
    y: corner[9 * triangle + i + 1]!,
    z: corner[9 * triangle + i + 2]!,
  });
  return [at(0), at(3), at(6)];
}

/** Whether two triangles are proven to keep a distance, given the corners of each at both ends. */
function isTriangleApart(
  [a, toA]: readonly [Corners, Corners],
  [b, toB]: readonly [Corners, Corners],
  least: number,
): boolean {
  return (
    EDGES.every(([i]): boolean => isCornerApartFromFace([a[i], ...b], [toA[i], ...toB], least)) &&
    EDGES.every(([i]): boolean => isCornerApartFromFace([b[i], ...a], [toB[i], ...toA], least)) &&
    EDGES.every(([i, j]): boolean =>
      EDGES.every(([k, l]): boolean =>
        isEdgeApartFromEdge([a[i], a[j], b[k], b[l]], [toA[i], toA[j], toB[k], toB[l]], least),
      ),
    )
  );
}

/** The corners at which each edge of a triangle begins and ends. */
const EDGES = [
  [0, 1],
  [1, 2],
  [2, 0],
] as const;
