import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySeparationOperations,
} from "@automovie/geometry";

import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";
import { copyReadout } from "./copyReadout";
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
 * @param work Its `found` receives the separation, from A to B, and its `searchError` how far
 *   rounding may move the distance.
 * @param reading Keep both bounds and the witnesses for a distance request.
 * @returns The distance (its lower endpoint for a reading), or `Infinity` when none is nearer than `within`.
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
  reading?: IClearanceReadout,
): number {
  const { surfaceSeparation: separation, found, surfaceStack: stack, leafBoxes: bBoxes } = work;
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

  // The ball of every node lies about a centre in the box of its root. Allow for both
  // turns, the translation, the norm and the sums, as the leaves do for their corners.
  const error: number =
    roundingOf(dpx, dpy, dpz, 0) + roundingOf(a[1]!, a[2]!, a[3]!, a[4]!) +
    roundingOf(b[1]!, b[2]!, b[3]!, b[4]!) + 128 * Number.MIN_VALUE;

  let least: number = Infinity;
  const { searchError } = work;
  searchError.under = 0;
  searchError.over = 0;
  // The header of a tree has the ball of its root behind the number of its nodes.
  if (between(a, 1, b, 1) >= within) return least;
  const ballsA: Float64Array = readSurfaceBalls(work, a);
  const ballsB: Float64Array = readSurfaceBalls(work, b);
  let transformed: number = -1;
  let top: number = 0;
  stack[top++] = 0;
  stack[top++] = 0;
  stack[top++] = -Infinity;
  while (top > 0 && least > touch) {
    top -= 3;
    const nodeA: number = stack[top]!;
    const nodeB: number = stack[top + 1]!;
    const dist: number = stack[top + 2]!;
    const limit: number = within < least ? within : least;
    if (dist >= limit) continue;
    const fromA: number = SURFACE_TREE_HEADER + 8 * nodeA;
    const fromB: number = SURFACE_TREE_HEADER + 8 * nodeB;
    const countA: number = a[fromA + 7]!;
    const countB: number = b[fromB + 7]!;
    if (countA > 0 && countB > 0) {
      const firstIndexA: number = a[fromA + 6]!;
      const firstIndexB: number = b[fromB + 6]!;
      // Splitting A leaves the same B boxes valid for the next pair in this pose.
      if (nodeB !== transformed) {
        transformed = nodeB;
        for (let j: number = 0; j < countB; ++j) {
          const baseB: number = cornersB + 9 * (firstIndexB + j);
          let bMinX: number = Infinity;
          let bMinY: number = Infinity;
          let bMinZ: number = Infinity;
          let bMaxX: number = -Infinity;
          let bMaxY: number = -Infinity;
          let bMaxZ: number = -Infinity;
          let bScale: number = Math.max(Math.abs(tx), Math.abs(ty), Math.abs(tz));
          for (let v: number = 0; v < 9; v += 3) {
            const vx: number = b[baseB + v]!;
            const vy: number = b[baseB + v + 1]!;
            const vz: number = b[baseB + v + 2]!;
            const vAbs: number = Math.max(Math.abs(vx), Math.abs(vy), Math.abs(vz));
            if (vAbs > bScale) bScale = vAbs;
            const ax: number = m00 * vx + m01 * vy + m02 * vz + tx;
            const ay: number = m10 * vx + m11 * vy + m12 * vz + ty;
            const az: number = m20 * vx + m21 * vy + m22 * vz + tz;
            if (ax < bMinX) bMinX = ax;
            if (ax > bMaxX) bMaxX = ax;
            if (ay < bMinY) bMinY = ay;
            if (ay > bMaxY) bMaxY = ay;
            if (az < bMinZ) bMinZ = az;
            if (az > bMaxZ) bMaxZ = az;
          }
          const outB: number = 7 * j;
          bBoxes[outB] = bMinX;
          bBoxes[outB + 1] = bMinY;
          bBoxes[outB + 2] = bMinZ;
          bBoxes[outB + 3] = bMaxX;
          bBoxes[outB + 4] = bMaxY;
          bBoxes[outB + 5] = bMaxZ;
          // Relative quaternion + matrix-vector product + translation rounding margin.
          bBoxes[outB + 6] = 32 * (Number.EPSILON * bScale + Number.MIN_VALUE);
        }
      }
      for (let i: number = 0; i < countA; ++i) {
        const triIndexA: number = firstIndexA + i;
        const baseA: number = cornersA + 9 * triIndexA;
        const x0: number = a[baseA]!;
        const y0: number = a[baseA + 1]!;
        const z0: number = a[baseA + 2]!;
        const x1: number = a[baseA + 3]!;
        const y1: number = a[baseA + 4]!;
        const z1: number = a[baseA + 5]!;
        const x2: number = a[baseA + 6]!;
        const y2: number = a[baseA + 7]!;
        const z2: number = a[baseA + 8]!;
        const aMinX: number = x0 < x1 ? (x0 < x2 ? x0 : x2) : (x1 < x2 ? x1 : x2);
        const aMaxX: number = x0 > x1 ? (x0 > x2 ? x0 : x2) : (x1 > x2 ? x1 : x2);
        const aMinY: number = y0 < y1 ? (y0 < y2 ? y0 : y2) : (y1 < y2 ? y1 : y2);
        const aMaxY: number = y0 > y1 ? (y0 > y2 ? y0 : y2) : (y1 > y2 ? y1 : y2);
        const aMinZ: number = z0 < z1 ? (z0 < z2 ? z0 : z2) : (z1 < z2 ? z1 : z2);
        const aMaxZ: number = z0 > z1 ? (z0 > z2 ? z0 : z2) : (z1 > z2 ? z1 : z2);
        let triangleA: ReturnType<typeof readSurfaceTriangle> | undefined;
        for (let j: number = 0; j < countB; ++j) {
          const bestLimit: number = within < least ? within : least;
          if (bestLimit < Infinity) {
            const outB: number = 7 * j;
            const bMinX: number = bBoxes[outB]!;
            const bMinY: number = bBoxes[outB + 1]!;
            const bMinZ: number = bBoxes[outB + 2]!;
            const bMaxX: number = bBoxes[outB + 3]!;
            const bMaxY: number = bBoxes[outB + 4]!;
            const bMaxZ: number = bBoxes[outB + 5]!;
            const bErr: number = bBoxes[outB + 6]!;
            let dx: number = 0;
            if (bMinX > aMaxX) {
              const raw: number = bMinX - aMaxX - bErr - 4 * Number.EPSILON * Math.max(Math.abs(bMinX), Math.abs(aMaxX));
              if (raw > 0) dx = raw;
            } else if (aMinX > bMaxX) {
              const raw: number = aMinX - bMaxX - bErr - 4 * Number.EPSILON * Math.max(Math.abs(aMinX), Math.abs(bMaxX));
              if (raw > 0) dx = raw;
            }
            let dy: number = 0;
            if (bMinY > aMaxY) {
              const raw: number = bMinY - aMaxY - bErr - 4 * Number.EPSILON * Math.max(Math.abs(bMinY), Math.abs(aMaxY));
              if (raw > 0) dy = raw;
            } else if (aMinY > bMaxY) {
              const raw: number = aMinY - bMaxY - bErr - 4 * Number.EPSILON * Math.max(Math.abs(aMinY), Math.abs(bMaxY));
              if (raw > 0) dy = raw;
            }
            let dz: number = 0;
            if (bMinZ > aMaxZ) {
              const raw: number = bMinZ - aMaxZ - bErr - 4 * Number.EPSILON * Math.max(Math.abs(bMinZ), Math.abs(aMaxZ));
              if (raw > 0) dz = raw;
            } else if (aMinZ > bMaxZ) {
              const raw: number = aMinZ - bMaxZ - bErr - 4 * Number.EPSILON * Math.max(Math.abs(aMinZ), Math.abs(bMaxZ));
              if (raw > 0) dz = raw;
            }
            if (dx > 0 || dy > 0 || dz > 0) {
              const maxAxis: number = dx > dy ? (dx > dz ? dx : dz) : (dy > dz ? dy : dz);
              const axisLo: number = maxAxis * (1 - 4 * Number.EPSILON);
              if (axisLo < Infinity && axisLo > bestLimit) continue;
              if ((dx > 0 ? 1 : 0) + (dy > 0 ? 1 : 0) + (dz > 0 ? 1 : 0) > 1) {
                const sx: number = dx / maxAxis;
                const sy: number = dy / maxAxis;
                const sz: number = dz / maxAxis;
                const distLo: number = maxAxis * Math.sqrt(sx * sx + sy * sy + sz * sz) * (1 - 4 * Number.EPSILON);
                if (distLo < Infinity && distLo > bestLimit) continue;
              }
            }
          }
          triangleA ??= readSurfaceTriangle(work, a, cornersA, triIndexA);
          const triangleB = readSurfaceTriangle(
            work,
            b,
            cornersB,
            firstIndexB + j,
          );
          if (
            AutoMovieGeometrySeparationOperations.separateCores(
              triangleA,
              places,
              atA,
              triangleB,
              places,
              atB,
              bestLimit,
              separation,
              found,
              false,
              reading !== undefined,
            )
          ) {
            if (reading) {
              // Only the upper bound can exclude the next candidate.
              // Adjacent gaps can share it but have different projections.
              const { near, far } = separation.sphere;
              const gap = separation.exact;
              if (far === least && gap && work.trialGap &&
                AutoMovieGeometrySeparationOperations.compareSeparationGaps(gap, work.trialGap) >= 0) continue;
              least = far;
              reading.near = near;
              reading.far = far;
              work.trialGap = gap;
              copyReadout(found, reading);
              if (near <= touch) return near;
              continue;
            }
            least = found.distance;
            // Also a pair that a nearer one replaced may lie nearer than it was read.
            const { certified, sphere } = separation;
            searchError.under = Math.max(searchError.under, certified ? least - sphere.near : separation.under);
            searchError.over = certified ? sphere.far - least : separation.over;
            if (least <= touch) return least;
          }
        }
      }
      continue;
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
    let one: number;
    let other: number;
    if (splitA) {
      // Transform the shared B node ball into A's frame once for both children of A.
      const ballB: number = ballOf(b, ballsB, nodeB);
      const bx: number = ballsB[ballB]!;
      const by: number = ballsB[ballB + 1]!;
      const bz: number = ballsB[ballB + 2]!;
      const rb: number = ballsB[ballB + 3]!;
      const bxA: number = m00 * bx + m01 * by + m02 * bz + tx;
      const byA: number = m10 * bx + m11 * by + m12 * bz + ty;
      const bzA: number = m20 * bx + m21 * by + m22 * bz + tz;
      const b1: number = ballOf(a, ballsA, firstNodeA);
      const b2: number = ballOf(a, ballsA, secondNodeA);
      one = AutoMovieGeometryMath.hypot(ballsA[b1]! - bxA, ballsA[b1 + 1]! - byA, ballsA[b1 + 2]! - bzA) -
        ballsA[b1 + 3]! - rb - error;
      other = AutoMovieGeometryMath.hypot(ballsA[b2]! - bxA, ballsA[b2 + 1]! - byA, ballsA[b2 + 2]! - bzA) -
        ballsA[b2 + 3]! - rb - error;
    } else {
      const ballA: number = ballOf(a, ballsA, nodeA);
      one = between(ballsA, ballA, ballsB, ballOf(b, ballsB, firstNodeB));
      other = between(ballsA, ballA, ballsB, ballOf(b, ballsB, secondNodeB));
    }
    if (one <= other) {
      if (other < limit) {
        stack[top++] = secondNodeA;
        stack[top++] = secondNodeB;
        stack[top++] = other;
      }
      if (one < limit) {
        stack[top++] = firstNodeA;
        stack[top++] = firstNodeB;
        stack[top++] = one;
      }
    } else {
      if (one < limit) {
        stack[top++] = firstNodeA;
        stack[top++] = firstNodeB;
        stack[top++] = one;
      }
      if (other < limit) {
        stack[top++] = secondNodeA;
        stack[top++] = secondNodeB;
        stack[top++] = other;
      }
    }
  }
  return reading && least < Infinity ? reading.near : least;

  /** A lower bound of the distance of two balls, each of four numbers: centre and radius. */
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
      ofA[ballA + 3]! - ofB[ballB + 3]! - error;
  }
}

/**
 * Metres by which rounding may move a length that is worked out from points within a ball.
 *
 * Each coordinate is scaled before the sum, which therefore cannot overflow for finite ones.
 */
function roundingOf(x: number, y: number, z: number, radius: number): number {
  const share: number = 128 * Number.EPSILON;
  return share * Math.abs(x) + share * Math.abs(y) + share * Math.abs(z) + 2 * share * radius;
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
