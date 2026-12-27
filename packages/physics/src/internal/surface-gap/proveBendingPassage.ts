import {
  type AutoMovieGeometrySpatialSearchOperations,
  AutoMovieGeometrySurfaceTreeOperations,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { isCornerApartFromFace } from "../continuous-contact/isCornerApartFromFace";
import { isEdgeApartFromEdge } from "../continuous-contact/isEdgeApartFromEdge";
import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";
import { doCrossingBoxesMeet } from "../surface-crossing/doCrossingBoxesMeet";
import { poseCrossingPart } from "../surface-crossing/poseCrossingPart";
import { measureTurnArc } from "./measureTurnArc";

/**
 * Prove that two surfaces of which one bends do not meet on their ways.
 *
 * Each triangle is held by the box of its corners at both ends. Where two of these boxes meet,
 * the corners of each triangle are proven to keep off the other face, and each edge off each
 * other edge. What a turning surface leaves the straight way by is added to the distance that
 * they keep.
 *
 * @param unsure Metres that they have to keep for the errors of their places.
 */
export function proveBendingPassage(
  [a, b]: readonly (readonly [ICrossingSlot, ICrossingSlot])[],
  unsure: number,
): boolean {
  const arcA: number | null = measureTurnArc(a!);
  const arcB: number | null = measureTurnArc(b!);
  if (arcA === null || arcB === null) return false;
  const least: number = unsure + arcA + arcB;
  if (!doCrossingBoxesMeet(boxWay(a!, arcA + unsure), boxWay(b!, arcB))) return true;
  const one: ISweep = sweep(a!);
  const other: ISweep = sweep(b!);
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

type Tree = AutoMovieGeometrySpatialSearchOperations.IRayHierarchy;
type Corners = readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];

/** A surface with the boxes of its whole way. */
interface ISweep {
  /** The triangles at the beginning. */
  readonly from: Tree;

  /** The same triangles, in the same order, at the end. */
  readonly to: Tree;

  /** The tree whose boxes hold both. In place of a triangle stand two corners of its box. */
  readonly boxes: Tree;
}

/** The box of a surface at both ends, wider by some metres. */
function boxWay([from, to]: readonly [ICrossingSlot, ICrossingSlot], more: number): Float64Array {
  return from.box.map((value: number, i: number): number =>
    i < 3 ? Math.min(value, to.box[i]!) - more : Math.max(value, to.box[i]!) + more,
  );
}

function sweep([start, end]: readonly [ICrossingSlot, ICrossingSlot]): ISweep {
  const from: Tree = poseCrossingPart(start).tree;
  const to: Tree = poseCrossingPart(end).tree;
  const corner: Float64Array = new Float64Array(from.corner.length);
  for (let at: number = 0; at < corner.length; at += 9)
    for (let axis: number = 0; axis < 3; ++axis) {
      const values: readonly number[] = [0, 3, 6].flatMap((i: number): readonly number[] => [
        from.corner[at + i + axis]!,
        to.corner[at + i + axis]!,
      ]);
      corner[at + axis] = Math.min(...values);
      corner[at + axis + 3] = Math.max(...values);
      corner[at + axis + 6] = corner[at + axis]!;
    }
  return {
    from,
    to,
    boxes: {
      ...from,
      corner,
      box: from.box.map((value: number, i: number): number =>
        i % 6 < 3 ? Math.min(value, to.box[i]!) : Math.max(value, to.box[i]!),
      ),
    },
  };
}

function readCorners({ corner }: Tree, triangle: number): Corners {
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
