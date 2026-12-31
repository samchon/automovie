import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
  AutoMovieGeometryTriangleGeometryOperations,
} from "@automovie/geometry";

import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";

/**
 * Find the point of a surface that is nearest to a point in the same frame. Of two
 * equally near ones the first in the order of the tree counts.
 *
 * @param weights Three numbers of scratch.
 * @param out Receives the point, then its triangle normal only at zero distance.
 * @param within Only accept distances strictly smaller than this radius.
 * @param deeperThan A signed probe cannot win if any triangle is this close.
 * @returns The distance, or `Infinity` without writing when either limit excludes it.
 */
export function nearestSurfacePoint(
  tree: Float64Array,
  x: number,
  y: number,
  z: number,
  weights: Float64Array,
  out: Float64Array,
  within: number = Infinity,
  deeperThan: number = -Infinity,
  stack: number[] = [],
  work: Pick<IClearanceWorkspace, "surfaceProjection"> = {},
): number {
  const corners: number = SURFACE_TREE_HEADER + 8 * tree[0]!;
  if (tree.length === corners || within <= 0) return Infinity;
  const limit = within * within;
  const rounding = Number.EPSILON * limit + Number.MIN_VALUE;
  let least = limit + rounding;
  let lower = limit === Infinity ? Number.MAX_VALUE : limit - rounding;
  if (within < Infinity && outside(0) > least) return Infinity;
  let winner: AutoMovieGeometryTriangleGeometryOperations.IExactTriangleWitness | undefined;
  let distanceSquared = Infinity;
  let project = false;
  let nearest: number = -1;
  let a: number = 0;
  let b: number = 0;
  let c: number = 0;
  let top: number = 0;
  stack[top++] = 0;
  stack[top++] = 0;
  while (top > 0) {
    top -= 2;
    const node: number = stack[top]!;
    const dist: number = stack[top + 1]!;
    if (dist > least) continue;
    const from: number = SURFACE_TREE_HEADER + 8 * node;
    const count: number = tree[from + 7]!;
    if (count > 0) {
      const first: number = corners + 9 * tree[from + 6]!;
      for (
        let triangle: number = first;
        triangle < first + 9 * count;
        triangle += 9
      ) {
        const ax = tree[triangle]!, ay = tree[triangle + 1]!, az = tree[triangle + 2]!;
        const bx = tree[triangle + 3]!, by = tree[triangle + 4]!, bz = tree[triangle + 5]!;
        const cx = tree[triangle + 6]!, cy = tree[triangle + 7]!, cz = tree[triangle + 8]!;
        const square = AutoMovieGeometryTriangleGeometryOperations.closestPointOnTriangle(
          x, y, z, ax, ay, az, bx, by, bz, cx, cy, cz, weights,
        );
        const error = AutoMovieGeometryTriangleGeometryOperations.surfaceProjectionError(
          x - ax, y - ay, z - az, bx - ax, by - ay, bz - az, cx - ax, cy - ay, cz - az, weights,
        );
        if (square - error > least) continue;
        if (square > error && square + error < lower) {
          least = square + error;
          lower = square - error;
          winner = undefined;
        } else {
          // A tiny residual on a wide face can lose every useful bit.
          // Compare original projections before tightening the search.
          work.surfaceProjection ??= { values: [], trial: [], retained: [] };
          const grids = work.surfaceProjection;
          const candidate = resolve(triangle, grids.trial);
          if (nearest < 0) {
            if (within < Infinity && !AutoMovieGeometryTriangleGeometryOperations.withinSurfaceRadius(candidate, within, false)) continue;
          } else {
            winner ??= resolve(nearest, grids.retained);
            const left = candidate.residual * winner.denominator;
            const right = winner.residual * candidate.denominator;
            if (left > right || (left === right && triangle > nearest)) continue;
          }
          const spare = grids.retained;
          grids.retained = grids.trial;
          grids.trial = spare;
          winner = candidate;
          const rounded = AutoMovieGeometryBinary64Operations.roundDyadicQuotient(
            { significand: candidate.residual, exponent: 0 },
            { significand: candidate.denominator, exponent: 0 },
          );
          const pad = Number.EPSILON * rounded + Number.MIN_VALUE;
          least = rounded + pad;
          lower = rounded === Infinity ? Number.MAX_VALUE : rounded - pad;
        }
        // Signed probes compare the published length, including a rounded tie.
        if (deeperThan >= 0 && Math.sqrt(least) <= deeperThan) return Infinity;
        nearest = triangle;
        distanceSquared = square;
        a = weights[0]!;
        b = weights[1]!;
        c = weights[2]!;
        project = AutoMovieGeometryTriangleGeometryOperations.needsExactSurfaceWeights(square, error, a, b, c);
      }
      continue;
    }
    const second: number = tree[from + 6]!;
    const one: number = outside(node + 1);
    const other: number = outside(second);
    if (one <= other) {
      if (other <= least) {
        stack[top++] = second;
        stack[top++] = other;
      }
      if (one <= least) {
        stack[top++] = node + 1;
        stack[top++] = one;
      }
    } else {
      if (one <= least) {
        stack[top++] = node + 1;
        stack[top++] = one;
      }
      if (other <= least) {
        stack[top++] = second;
        stack[top++] = other;
      }
    }
  }
  if (nearest < 0) return Infinity;
  const at: number = nearest;
  for (let axis: number = 0; !project && axis < 3; ++axis) {
    const u = a * tree[at + axis]!;
    const v = b * tree[at + 3 + axis]!;
    const w = c * tree[at + 6 + axis]!;
    const sum = u + v + w;
    // Allow for three products and two additions as in Geometry's nearest
    // search. Recover all coordinates together when the sum loses its sign
    // or can overflow. Keep the caller's witness intact on rejection.
    const scale = Math.abs(u) + Math.abs(v) + Math.abs(w);
    if (scale === Infinity || (scale > 0 && Math.abs(sum) <= 8 * Number.EPSILON * scale)) {
      project = true;
      break;
    }
    weights[axis] = sum;
  }
  let distance: number;
  if (project || winner || (deeperThan >= 0 && Math.sqrt(Math.max(0, lower)) <= deeperThan)) {
    work.surfaceProjection ??= { values: [], trial: [], retained: [] };
    const grids = work.surfaceProjection;
    winner ??= resolve(at, grids.retained);
    distance = AutoMovieGeometryTriangleGeometryOperations.writeTriangleProjection(winner, grids.retained, weights);
  } else distance = Math.sqrt(distanceSquared);
  if (distance <= deeperThan) return Infinity;
  out[0] = weights[0]!;
  out[1] = weights[1]!;
  out[2] = weights[2]!;
  if (distance > 0) return distance;
  const bx: number = tree[at +
    3]! -
    tree[at]!, by: number = tree[at +
    4]! -
    tree[at +
    1]!, bz: number = tree[at +
    5]! -
    tree[at +
    2]!;
  const cx: number = tree[at +
    6]! -
    tree[at]!, cy: number = tree[at +
    7]! -
    tree[at +
    1]!, cz: number = tree[at +
    8]! -
    tree[at +
    2]!;
  const nx: number = by * cz -
    bz * cy, ny: number = bz * cx -
    bx * cz, nz: number = bx * cy -
    by * cx;
  const length: number = AutoMovieGeometryMath.hypot(nx, ny, nz);
  out[3] = nx / length;
  out[4] = ny / length;
  out[5] = nz / length;
  return distance;

  function resolve(at: number, grid: bigint[]): AutoMovieGeometryTriangleGeometryOperations.IExactTriangleWitness {
    return AutoMovieGeometryTriangleGeometryOperations.exactTriangleWitness(tree, at, at + 3, at + 6, x, y, z, work.surfaceProjection!.values, grid);
  }

  /** Lower bound after one difference and a square per axis, then two sums. */
  function outside(node: number): number {
    const from: number = SURFACE_TREE_HEADER + 8 * node;
    const dx: number = Math.max(tree[from]! - x, 0, x - tree[from + 3]!);
    const dy: number = Math.max(tree[from + 1]! - y, 0, y - tree[from + 4]!);
    const dz: number = Math.max(tree[from + 2]! - z, 0, z - tree[from + 5]!);
    const square = dx * dx + dy * dy + dz * dz;
    return square === Infinity ? Number.MAX_VALUE :
      Math.max(0, square - 8 * (Number.EPSILON * square + Number.MIN_VALUE));
  }
}
