import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySeparationOperations as Separation,
  AutoMovieGeometrySurfaceGapOperations,
} from "@automovie/geometry";

import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";
import { readSurfaceTriangle } from "./readSurfaceTriangle";

/**
 * Find the two nearest triangles of two surfaces by walking both trees together.
 *
 * Node bounding spheres are evaluated lazily in frame A through one relative
 * rigid transform `B -> A`, avoiding eager per-node world transforms and heap
 * allocations while preserving O(1) root rejection.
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
  fill: typeof AutoMovieGeometrySurfaceGapOperations.fillSurfaceGapTriangle = AutoMovieGeometrySurfaceGapOperations.fillSurfaceGapTriangle,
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
  if (between(0, 0) < within) descend(0, 0);
  return least;

  function radiusOf(tree: Float64Array, node: number, from: number): number {
    if (node === 0) return tree[4]!;
    return (
      AutoMovieGeometryMath.hypot(
        tree[from + 3]! - tree[from]!,
        tree[from + 4]! - tree[from + 1]!,
        tree[from + 5]! - tree[from + 2]!,
      ) * 0.5
    );
  }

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
        const triangleA = readSurfaceTriangle(work, a, cornersA, firstIndexA + i, fill);
        for (let j: number = 0; j < countB; ++j) {
          const triangleB = readSurfaceTriangle(work, b, cornersB, firstIndexB + j, fill);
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
      (countA === 0 && radiusOf(a, nodeA, fromA) >= radiusOf(b, nodeB, fromB));
    const firstNodeA: number = splitA ? nodeA + 1 : nodeA;
    const firstNodeB: number = splitA ? nodeB : nodeB + 1;
    const secondNodeA: number = splitA ? a[fromA + 6]! : nodeA;
    const secondNodeB: number = splitA ? nodeB : b[fromB + 6]!;
    const one: number = between(firstNodeA, firstNodeB);
    const other: number = between(secondNodeA, secondNodeB);
    if (one <= other) {
      if (one < Math.min(within, least)) descend(firstNodeA, firstNodeB);
      if (other < Math.min(within, least)) descend(secondNodeA, secondNodeB);
    } else {
      if (other < Math.min(within, least)) descend(secondNodeA, secondNodeB);
      if (one < Math.min(within, least)) descend(firstNodeA, firstNodeB);
    }
  }

  function between(nodeA: number, nodeB: number): number {
    let ax: number;
    let ay: number;
    let az: number;
    let rA: number;
    if (nodeA === 0) {
      ax = a[1]!;
      ay = a[2]!;
      az = a[3]!;
      rA = a[4]!;
    } else {
      const fromA: number = SURFACE_TREE_HEADER + 8 * nodeA;
      ax = (a[fromA]! + a[fromA + 3]!) * 0.5;
      ay = (a[fromA + 1]! + a[fromA + 4]!) * 0.5;
      az = (a[fromA + 2]! + a[fromA + 5]!) * 0.5;
      rA =
        AutoMovieGeometryMath.hypot(
          a[fromA + 3]! - a[fromA]!,
          a[fromA + 4]! - a[fromA + 1]!,
          a[fromA + 5]! - a[fromA + 2]!,
        ) * 0.5;
    }

    let bx: number;
    let by: number;
    let bz: number;
    let rB: number;
    if (nodeB === 0) {
      bx = b[1]!;
      by = b[2]!;
      bz = b[3]!;
      rB = b[4]!;
    } else {
      const fromB: number = SURFACE_TREE_HEADER + 8 * nodeB;
      bx = (b[fromB]! + b[fromB + 3]!) * 0.5;
      by = (b[fromB + 1]! + b[fromB + 4]!) * 0.5;
      bz = (b[fromB + 2]! + b[fromB + 5]!) * 0.5;
      rB =
        AutoMovieGeometryMath.hypot(
          b[fromB + 3]! - b[fromB]!,
          b[fromB + 4]! - b[fromB + 1]!,
          b[fromB + 5]! - b[fromB + 2]!,
        ) * 0.5;
    }

    const bxA: number = m00 * bx + m01 * by + m02 * bz + tx;
    const byA: number = m10 * bx + m11 * by + m12 * bz + ty;
    const bzA: number = m20 * bx + m21 * by + m22 * bz + tz;
    return AutoMovieGeometryMath.hypot(ax - bxA, ay - byA, az - bzA) - rA - rB;
  }
}
