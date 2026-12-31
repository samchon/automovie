import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshSeparationOperations,
  AutoMovieGeometrySurfaceTreeOperations,
} from "@automovie/geometry";

import { upperHypot3 } from "../clearance/upperHypot3";
import { upperSum } from "../clearance/upperSum";
import { upperFrameProduct } from "./upperFrameProduct";

/**
 * Ask Geometry for a candidate direction, then prove a lower bound against
 * all six original corners. No error in the feature choice can enlarge it.
 */
export function prepareTriangleGap(): (
  a: Float64Array, b: Float64Array, overlapping: boolean,
) => number {
  const first = new Float64Array(9);
  const second = new Float64Array(9);
  const scratch = new Float64Array(3);
  const witness: AutoMovieGeometryMeshSeparationOperations.IMeshGapWitness = {
    kind: 0, i: 0, j: 0, k: 0, l: 0, s0: 0, s1: 0, s2: 0,
  };
  function component(axis: number): number {
    const { kind, i, j, k, l, s0, s1, s2 } = witness;
    if (kind === 0)
      return (second[k + axis]! - first[i + axis]!) +
        s1 * (second[l + axis]! - second[k + axis]!) -
        s0 * (first[j + axis]! - first[i + axis]!);
    const face = kind === 1 ? second : first;
    const corner = (kind === 1 ? first : second)[i + axis]!;
    const delta = s0 * (face[axis]! - corner) + s1 * (face[axis + 3]! - corner) +
      s2 * (face[axis + 6]! - corner);
    return kind === 1 ? delta : -delta;
  }
  return (a, b, overlapping) => {
    // Subtract a common origin and fit the feature search into a unit box.
    // Only the suggested direction depends on this rounded change of scale.
    let size = 0;
    for (let i = 0; i < 9; ++i) {
      first[i] = a[i]! - a[i % 3]!;
      second[i] = b[i]! - a[i % 3]!;
      size = Math.max(size, Math.abs(first[i]!), Math.abs(second[i]!));
    }
    // The difference of two distant corners can overflow.
    if (size === 0 || size === Infinity) return 0;
    for (let i = 0; i < 9; ++i) {
      first[i] = first[i]! / size;
      second[i] = second[i]! / size;
    }
    // Any edge that goes through ends the question, wherever it does so.
    if (overlapping && AutoMovieGeometrySurfaceTreeOperations.crossTriangles(first, 0, second, 0)) return 0;
    const squared = AutoMovieGeometryMeshSeparationOperations.measureTrianglePairGap(first, second, scratch, witness);
    // Without a nearest feature the witness suggests no direction.
    if (squared === 0 || squared === Infinity) return 0;
    const x = component(0), y = component(1), z = component(2);
    const scale = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
    if (scale === 0) return 0;
    const u = x / scale, v = y / scale, w = z / scale;
    const gap = -upperSum(support(a, u, v, w), support(b, -u, -v, -w));
    return gap > 0
      ? Math.max(0, AutoMovieGeometryMath.adjacentFloat64(gap / upperHypot3(u, v, w), false))
      : 0;
  };
}

/** Upper support on the three stored corners in a given direction. */
function support(corners: Float64Array, x: number, y: number, z: number): number {
  let high = -Infinity;
  for (let i = 0; i < 9; i += 3)
    high = Math.max(high, upperSum(
      upperSum(upperFrameProduct(x, corners[i]!), upperFrameProduct(y, corners[i + 1]!)),
      upperFrameProduct(z, corners[i + 2]!),
    ));
  return high;
}
