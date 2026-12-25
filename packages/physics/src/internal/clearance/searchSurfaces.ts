import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySeparationOperations as Separation,
  AutoMovieGeometrySurfaceGapOperations,
} from "@automovie/geometry";

import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";
import { placePoint } from "./placePoint";

/**
 * Find the two nearest triangles of two surfaces by walking both trees together.
 *
 * Boxes are compared by the balls around them, because the two frames are turned
 * against each other.
 *
 * @param within Give up beyond this distance. It lies above `touch`.
 * @param touch Search no further once they are as near as this.
 * @param work Its `found` receives the separation, from A to B.
 * @returns The distance, or `Infinity` when none is nearer than `within`.
 */
export function searchSurfaces(
  a: Float64Array,
  atA: number,
  b: Float64Array,
  atB: number,
  places: Float64Array,
  within: number,
  touch: number,
  { separation, triangles: [triangleA, triangleB], found }: IClearanceWorkspace,
): number {
  const { fillSurfaceGapTriangle } = AutoMovieGeometrySurfaceGapOperations;
  const ballsA: Float64Array = placeBalls(a, atA), ballsB: Float64Array = placeBalls(b, atB);
  const cornersA: number = SURFACE_TREE_HEADER +
    8 * a[0]!, cornersB: number = SURFACE_TREE_HEADER +
    8 * b[0]!;
  let least: number = Infinity;
  if (between(0, 0) < within) descend(0, 0);
  return least;

  function descend(nodeA: number, nodeB: number): void {
    if (least <= touch) return;
    const fromA: number = SURFACE_TREE_HEADER +
      8 * nodeA, fromB: number = SURFACE_TREE_HEADER +
      8 * nodeB;
    const countA: number = a[fromA + 7]!, countB: number = b[fromB + 7]!;
    if (countA > 0 && countB > 0) {
      const firstA: number = cornersA +
        9 * a[fromA +
        6]!, firstB: number = cornersB +
        9 * b[fromB +
        6]!;
      for (let one: number = firstA; one < firstA + 9 * countA; one += 9) {
        fillSurfaceGapTriangle(triangleA, a, one, null, 0);
        for (
          let other: number = firstB;
          other < firstB + 9 * countB;
          other += 9
        ) {
          fillSurfaceGapTriangle(triangleB, b, other, null, 0);
          if (
            Separation.separateCores(triangleA, places, atA, triangleB, places, atB, Math.min(within, least), separation, found)
          )
            least = found.distance;
        }
      }
      return;
    }
    const splitA: boolean = countB > 0 ||
      (countA === 0 &&
      ballsA[4 * nodeA +
      3]! >= ballsB[4 * nodeB +
      3]!);
    const pairs: readonly [readonly [number, number], readonly [number, number]] = splitA
      ? [
          [nodeA + 1, nodeB],
          [a[fromA + 6]!, nodeB],
        ]
      : [
          [nodeA, nodeB + 1],
          [nodeA, b[fromB + 6]!],
        ];
    const one: number = between(...pairs[0]), other: number = between(...pairs[1]);
    if (Math.min(one, other) < Math.min(within, least))
      descend(...pairs[one <= other ? 0 : 1]);
    if (Math.max(one, other) < Math.min(within, least))
      descend(...pairs[one <= other ? 1 : 0]);
  }

  function between(nodeA: number, nodeB: number): number {
    const i: number = 4 * nodeA, j: number = 4 * nodeB;
    return AutoMovieGeometryMath.hypot(ballsA[i]! - ballsB[j]!, ballsA[i + 1]! - ballsB[j + 1]!, ballsA[i + 2]! - ballsB[j + 2]!) -
      ballsA[i +
      3]! -
      ballsB[j +
      3]!;
  }

  /** World centre and radius of the ball around the box of each node. */
  function placeBalls(tree: Float64Array, at: number): Float64Array {
    const balls: Float64Array = new Float64Array(4 * tree[0]!);
    for (let node: number = 0; node < tree[0]!; ++node) {
      const from: number = SURFACE_TREE_HEADER + 8 * node;
      const ball: Float64Array = balls.subarray(4 * node, 4 * node + 4);
      for (let axis: number = 0; axis < 3; ++axis)
        ball[axis] = (tree[from +
        axis]! +
        tree[from +
        3 +
        axis]!) / 2;
      ball[3] =
        AutoMovieGeometryMath.hypot(tree[from + 3]! - tree[from]!, tree[from + 4]! - tree[from + 1]!, tree[from + 5]! - tree[from + 2]!) / 2;
      placePoint(places, at, ball, 0, ball);
    }
    return balls;
  }
}
