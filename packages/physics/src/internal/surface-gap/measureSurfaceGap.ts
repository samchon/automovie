import {
  type AutoMovieGeometrySpatialSearchOperations,
  AutoMovieGeometryMeshSeparationOperations,
  AutoMovieGeometrySurfaceTreeOperations,
} from "@automovie/geometry";

import type { IGapSide } from "./IGapSide";
import { boxInGapFrame } from "./boxInGapFrame";
import { invertGapFrame } from "./invertGapFrame";
import { joinGapFrames } from "./joinGapFrames";

/**
 * Measure how far two surfaces are apart, each by the tree in its own frame.
 *
 * Both trees are walked together, the nearer half first. A pair of boxes that keeps more than
 * is asked, or more than the nearest triangles found so far, is left out with all below it.
 * Boxes are compared in the frame of `a` and triangles in the world.
 *
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): the descent of two trees
 *   to the least distance
 *
 * @param least Metres. A pair of triangles no farther apart ends the search.
 * @param enough Metres from which on a lower bound serves as well as the distance.
 * @returns The distance where it is not above `enough`, else a number above `enough` that they
 *   keep at least, or `null` where two triangles cross or come within `least`, and where the
 *   frame of `a` is flat.
 */
export function measureSurfaceGap(
  a: IGapSide,
  b: IGapSide,
  least: number,
  enough: number,
): number | null {
  const inverse: Float64Array | null = invertGapFrame(a.frame);
  if (inverse === null) return null;
  const between: Float64Array = joinGapFrames(inverse, b.frame);
  const sizeA: Float64Array = measureAxes(a.frame);
  const sizeB: Float64Array = measureAxes(b.frame);
  const widestA: number = Math.max(...sizeA);
  const widestB: number = Math.max(...sizeB);
  const rows: Float64Array = Float64Array.from({ length: 3 }, (_, axis: number): number => {
    const x: number = inverse[axis]!;
    const y: number = inverse[3 + axis]!;
    const z: number = inverse[6 + axis]!;
    return Math.sqrt(x * x + y * y + z * z);
  });
  const square: number = measureSquareness(a.frame, sizeA);
  const held: Float64Array = new Float64Array(6);
  const boxA: Float64Array = new Float64Array(6);
  const boxB: Float64Array = new Float64Array(6);
  const cornersA: Float64Array = new Float64Array(9);
  const cornersB: Float64Array = new Float64Array(9);
  const scratch: Float64Array = new Float64Array(3);
  let best: number = Infinity;

  /**
   * Metres that a box of `a` and one of `b` keep at least. The gaps along the axes add up as in a
   * right-angled frame but for its share of skewness, and each of them counts alone as well.
   */
  function bound(one: Float64Array, at: number, other: Float64Array, bt: number): number {
    boxInGapFrame(between, other, bt, held);
    let sum: number = 0;
    let single: number = 0;
    for (let axis: number = 0; axis < 3; ++axis) {
      const below: number = one[at + axis]! - held[axis + 3]!;
      const above: number = held[axis]! - one[at + axis + 3]!;
      const way: number = below > above ? below : above;
      if (way <= 0) continue;
      const long: number = way * sizeA[axis]!;
      sum += long * long;
      single = Math.max(single, way / rows[axis]!);
    }
    return Math.max(single, square * Math.sqrt(sum));
  }

  /** @returns Whether all triangles of two leaves keep more than `least`. */
  function compare(one: number, other: number): boolean {
    const endA: number = a.tree.first[one]! + a.tree.span[one]!;
    const endB: number = b.tree.first[other]! + b.tree.span[other]!;
    for (let k: number = a.tree.first[one]!; k < endA; ++k) {
      boxTriangle(a.tree.corner, 9 * k, boxA);
      let carried: boolean = false;
      for (let l: number = b.tree.first[other]!; l < endB; ++l) {
        boxTriangle(b.tree.corner, 9 * l, boxB);
        const apart: number = bound(boxA, 0, boxB, 0);
        if (apart > enough || apart >= best) {
          best = Math.min(best, apart);
          continue;
        }
        if (!carried) carryTriangle(a.tree.corner, 9 * k, a.frame, cornersA);
        carried = true;
        carryTriangle(b.tree.corner, 9 * l, b.frame, cornersB);
        const distance: number = Math.sqrt(
          AutoMovieGeometryMeshSeparationOperations.triangleDistance2(cornersA, cornersB, scratch),
        );
        // Triangles that cross have no distance, and their boxes always meet.
        if (distance <= least || (apart === 0 && doTrianglesCross(cornersA, cornersB)))
          return false;
        best = Math.min(best, distance);
      }
    }
    return true;
  }

  function walk(one: number, other: number, apart: number): boolean {
    if (apart > enough || apart >= best) {
      best = Math.min(best, apart);
      return true;
    }
    const leafA: boolean = a.tree.leftChild[one]! < 0;
    const leafB: boolean = b.tree.leftChild[other]! < 0;
    if (leafA && leafB) return compare(one, other);
    const openA: boolean =
      leafB ||
      (!leafA && widthOf(a.tree, one) * widestA >= widthOf(b.tree, other) * widestB);
    const [left, right]: readonly [number, number] = openA
      ? [a.tree.leftChild[one]!, a.tree.rightChild[one]!]
      : [b.tree.leftChild[other]!, b.tree.rightChild[other]!];
    const toLeft: number = openA
      ? bound(a.tree.box, 6 * left, b.tree.box, 6 * other)
      : bound(a.tree.box, 6 * one, b.tree.box, 6 * left);
    const toRight: number = openA
      ? bound(a.tree.box, 6 * right, b.tree.box, 6 * other)
      : bound(a.tree.box, 6 * one, b.tree.box, 6 * right);
    const go = (child: number, way: number): boolean =>
      openA ? walk(child, other, way) : walk(one, child, way);
    return toLeft <= toRight
      ? go(left, toLeft) && go(right, toRight)
      : go(right, toRight) && go(left, toLeft);
  }

  if (a.tree.order.length === 0 || b.tree.order.length === 0) return Infinity;
  return walk(0, 0, bound(a.tree.box, 0, b.tree.box, 0)) ? best : null;
}

/** The length of each axis of a frame. */
function measureAxes(frame: Float64Array): Float64Array {
  return Float64Array.from({ length: 3 }, (_, axis: number): number => {
    const x: number = frame[3 * axis]!;
    const y: number = frame[3 * axis + 1]!;
    const z: number = frame[3 * axis + 2]!;
    return Math.sqrt(x * x + y * y + z * z);
  });
}

/**
 * The share of the length in a right-angled frame that a way has at least in this one.
 *
 * With the lengths y along the axes and no cosine between two axes above c, its square is no
 * less than the sum of the squares minus 2 c times the sum of the products of two, and that sum
 * is no greater than the sum of the squares.
 */
function measureSquareness(frame: Float64Array, sizes: Float64Array): number {
  let cosine: number = 0;
  for (let axis: number = 0; axis < 3; ++axis) {
    const next: number = (axis + 1) % 3;
    let product: number = 0;
    for (let i: number = 0; i < 3; ++i)
      product += frame[3 * axis + i]! * frame[3 * next + i]!;
    cosine = Math.max(cosine, Math.abs(product) / (sizes[axis]! * sizes[next]!));
  }
  return Math.sqrt(Math.max(0, 1 - 2 * cosine));
}

function boxTriangle(corner: Float64Array, at: number, out: Float64Array): void {
  for (let axis: number = 0; axis < 3; ++axis) {
    const x: number = corner[at + axis]!;
    const y: number = corner[at + axis + 3]!;
    const z: number = corner[at + axis + 6]!;
    out[axis] = Math.min(x, y, z);
    out[axis + 3] = Math.max(x, y, z);
  }
}

/** Carry three corners into the world. */
function carryTriangle(
  corner: Float64Array,
  at: number,
  frame: Float64Array,
  out: Float64Array,
): void {
  for (let i: number = 0; i < 9; i += 3)
    for (let axis: number = 0; axis < 3; ++axis)
      out[i + axis] =
        frame[axis]! * corner[at + i]! +
        frame[3 + axis]! * corner[at + i + 1]! +
        frame[6 + axis]! * corner[at + i + 2]! +
        frame[9 + axis]!;
}

/** Whether an edge of one triangle goes through the other one. */
function doTrianglesCross(one: Float64Array, other: Float64Array): boolean {
  for (let from: number = 0; from < 9; from += 3) {
    const to: number = (from + 3) % 9;
    if (
      AutoMovieGeometrySurfaceTreeOperations.crossSegmentTriangle(one, from, to, other, 0) >= 0 ||
      AutoMovieGeometrySurfaceTreeOperations.crossSegmentTriangle(other, from, to, one, 0) >= 0
    )
      return true;
  }
  return false;
}

/** The longest side of the box of a node. */
function widthOf(
  { box }: AutoMovieGeometrySpatialSearchOperations.IRayHierarchy,
  node: number,
): number {
  const at: number = 6 * node;
  return Math.max(
    box[at + 3]! - box[at]!,
    box[at + 4]! - box[at + 1]!,
    box[at + 5]! - box[at + 2]!,
  );
}
