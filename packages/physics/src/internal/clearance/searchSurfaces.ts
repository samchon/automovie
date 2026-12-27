import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySeparationOperations as Separation,
} from "@automovie/geometry";

import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";
import { readSurfaceBalls } from "./readSurfaceBalls";
import { readSurfaceTriangle } from "./readSurfaceTriangle";

/**
 * Find the two nearest triangles of two surfaces by walking both trees together.
 *
 * The ball around a node stays in the frame of its tree and is worked out at its first visit. One
 * relative rigid transform `B -> A` takes the centres of B into the frame of A, so nothing is placed
 * before it is asked, and two roots that lie far apart ask for nothing else.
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
  work: IClearanceWorkspace,
): number {
  const { separation, found } = work;
  const cornersA: number = SURFACE_TREE_HEADER + 8 * a[0]!;
  const cornersB: number = SURFACE_TREE_HEADER + 8 * b[0]!;

  // One relative rigid transform B -> A: qBA = conj(qA) * qB, tBA = R_A^T * (pB - pA).
  const qax: number = places[atA + 3]!;
  const qay: number = places[atA + 4]!;
  const qaz: number = places[atA + 5]!;
  const qaw: number = places[atA + 6]!;
  const qbx: number = places[atB + 3]!;
  const qby: number = places[atB + 4]!;
  const qbz: number = places[atB + 5]!;
  const qbw: number = places[atB + 6]!;

  const rx: number = qaw * qbx - qax * qbw - qay * qbz + qaz * qby;
  const ry: number = qaw * qby + qax * qbz - qay * qbw - qaz * qbx;
  const rz: number = qaw * qbz - qax * qby + qay * qbx - qaz * qbw;
  const rw: number = qaw * qbw + qax * qbx + qay * qby + qaz * qbz;

  const xx: number = rx * rx;
  const yy: number = ry * ry;
  const zz: number = rz * rz;
  const xy: number = rx * ry;
  const xz: number = rx * rz;
  const yz: number = ry * rz;
  const wx: number = rw * rx;
  const wy: number = rw * ry;
  const wz: number = rw * rz;

  const m00: number = 1 - 2 * (yy + zz);
  const m01: number = 2 * (xy - wz);
  const m02: number = 2 * (xz + wy);
  const m10: number = 2 * (xy + wz);
  const m11: number = 1 - 2 * (xx + zz);
  const m12: number = 2 * (yz - wx);
  const m20: number = 2 * (xz - wy);
  const m21: number = 2 * (yz + wx);
  const m22: number = 1 - 2 * (xx + yy);

  const dpx: number = places[atB]! - places[atA]!;
  const dpy: number = places[atB + 1]! - places[atA + 1]!;
  const dpz: number = places[atB + 2]! - places[atA + 2]!;
  const cax: number = -qax;
  const cay: number = -qay;
  const caz: number = -qaz;
  const ux: number = 2 * (cay * dpz - caz * dpy);
  const uy: number = 2 * (caz * dpx - cax * dpz);
  const uz: number = 2 * (cax * dpy - cay * dpx);
  const tx: number = dpx + qaw * ux + cay * uz - caz * uy;
  const ty: number = dpy + qaw * uy + caz * ux - cax * uz;
  const tz: number = dpz + qaw * uz + cax * uy - cay * ux;

  let least: number = Infinity;
  // The header of a tree has the ball of its root behind the number of its nodes.
  if (!(between(a, 1, b, 1) < within)) return least;
  const ballsA: Float64Array = readSurfaceBalls(work, a);
  const ballsB: Float64Array = readSurfaceBalls(work, b);
  descend(0, 0);
  return least;

  function descend(nodeA: number, nodeB: number): void {
    if (least <= touch) return;
    const fromA: number = SURFACE_TREE_HEADER + 8 * nodeA;
    const fromB: number = SURFACE_TREE_HEADER + 8 * nodeB;
    const countA: number = a[fromA + 7]!;
    const countB: number = b[fromB + 7]!;
    if (countA > 0 && countB > 0) {
      const firstIndexA: number = a[fromA + 6]!;
      const firstIndexB: number = b[fromB + 6]!;
      for (let i: number = 0; i < countA; ++i) {
        const triangleA = readSurfaceTriangle(
          work,
          a,
          cornersA,
          firstIndexA + i,
        );
        for (let j: number = 0; j < countB; ++j) {
          const triangleB = readSurfaceTriangle(
            work,
            b,
            cornersB,
            firstIndexB + j,
          );
          if (
            Separation.separateCores(
              triangleA,
              places,
              atA,
              triangleB,
              places,
              atB,
              Math.min(within, least),
              separation,
              found,
            )
          )
            least = found.distance;
        }
      }
      return;
    }
    const splitA: boolean =
      countB > 0 ||
      (countA === 0 &&
        ballsA[ballOf(a, ballsA, nodeA) +
        3]! >= ballsB[ballOf(b, ballsB, nodeB) +
        3]!);
    const firstNodeA: number = splitA ? nodeA + 1 : nodeA;
    const firstNodeB: number = splitA ? nodeB : nodeB + 1;
    const secondNodeA: number = splitA ? a[fromA + 6]! : nodeA;
    const secondNodeB: number = splitA ? nodeB : b[fromB + 6]!;
    const one: number = between(
      ballsA,
      ballOf(a, ballsA, firstNodeA),
      ballsB,
      ballOf(b, ballsB, firstNodeB),
    );
    const other: number = between(
      ballsA,
      ballOf(a, ballsA, secondNodeA),
      ballsB,
      ballOf(b, ballsB, secondNodeB),
    );
    if (one <= other) {
      if (one < Math.min(within, least)) descend(firstNodeA, firstNodeB);
      if (other < Math.min(within, least)) descend(secondNodeA, secondNodeB);
    } else {
      if (other < Math.min(within, least)) descend(secondNodeA, secondNodeB);
      if (one < Math.min(within, least)) descend(firstNodeA, firstNodeB);
    }
  }

  /** The distance of two balls, each of four numbers: centre and radius. */
  function between(
    ofA: Float64Array,
    ballA: number,
    ofB: Float64Array,
    ballB: number,
  ): number {
    const bx: number = ofB[ballB]!;
    const by: number = ofB[ballB + 1]!;
    const bz: number = ofB[ballB + 2]!;
    const bxA: number = m00 * bx + m01 * by + m02 * bz + tx;
    const byA: number = m10 * bx + m11 * by + m12 * bz + ty;
    const bzA: number = m20 * bx + m21 * by + m22 * bz + tz;
    return AutoMovieGeometryMath.hypot(ofA[ballA]! - bxA, ofA[ballA + 1]! - byA, ofA[ballA + 2]! - bzA) -
      ofA[ballA + 3]! - ofB[ballB + 3]!;
  }
}

/** Where the ball of a node stands in the list of its tree, written there when nobody asked for it before. */
function ballOf(tree: Float64Array, balls: Float64Array, node: number): number {
  const at: number = 4 * node;
  if (balls[at + 3]! >= 0) return at;
  if (node === 0) {
    for (let k: number = 0; k < 4; ++k) balls[k] = tree[1 + k]!;
    return at;
  }
  const from: number = SURFACE_TREE_HEADER + 8 * node;
  for (let axis: number = 0; axis < 3; ++axis)
    balls[at + axis] = (tree[from + axis]! + tree[from + axis + 3]!) * 0.5;
  balls[at + 3] =
    AutoMovieGeometryMath.hypot(
      tree[from + 3]! - tree[from]!,
      tree[from + 4]! - tree[from + 1]!,
      tree[from + 5]! - tree[from + 2]!,
    ) * 0.5;
  return at;
}
