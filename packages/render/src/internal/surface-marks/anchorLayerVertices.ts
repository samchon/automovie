import type { AutoMovieGeometrySpatialSearchOperations } from "@automovie/geometry";
import type * as THREE from "three";

import type { ILinkSurfaceTriangle } from "./ILinkSurfaceTriangle";

/**
 * Find the nearest source triangle and its barycentric shares for each layer vertex.
 *
 * Centroids choose among all carriers. A vertex on a welded seam can borrow
 * weights only from the carrier chosen for its slice.
 */
export function anchorLayerVertices(
  tree: AutoMovieGeometrySpatialSearchOperations.IRayHierarchy,
  sourceTriangles: readonly ILinkSurfaceTriangle[],
  targetPositions: Float64Array,
  carrier?: THREE.Mesh,
): readonly IAnchor[] {
  const vertexCount: number = targetPositions.length / 3;
  if (sourceTriangles.length === 0 || vertexCount === 0) return [];
  const result: IAnchor[] = new Array(vertexCount);
  const bary: [number, number, number] = [1, 0, 0];
  const { box, corner, order, leftChild, rightChild, first, span } = tree;
  for (let v: number = 0; v < vertexCount; ++v) {
    const px: number = targetPositions[3 * v]!;
    const py: number = targetPositions[3 * v + 1]!;
    const pz: number = targetPositions[3 * v + 2]!;
    let bestTri: number = -1;
    let bestDistSq: number = Infinity;
    let bestS0: number = 1;
    let bestS1: number = 0;
    let bestS2: number = 0;

    function distance(node: number): number {
      const b: number = node * 6;
      const dx: number = Math.max(box[b]! - px, 0, px - box[b + 3]!);
      const dy: number = Math.max(box[b + 1]! - py, 0, py - box[b + 4]!);
      const dz: number = Math.max(box[b + 2]! - pz, 0, pz - box[b + 5]!);
      return dx * dx + dy * dy + dz * dz;
    }

    function visit(node: number): void {
      const left: number = leftChild[node]!;
      if (left >= 0) {
        const right: number = rightChild[node]!;
        const a: number = distance(left);
        const b: number = distance(right);
        // Reread the best distance after the nearer child. Keep ties open.
        if (a <= b) {
          if (a <= bestDistSq) visit(left);
          if (b <= bestDistSq) visit(right);
        } else {
          if (b <= bestDistSq) visit(right);
          if (a <= bestDistSq) visit(left);
        }
        return;
      }
      const end: number = first[node]! + span[node]!;
      for (let k: number = first[node]!; k < end; ++k) {
        const t: number = order[k]!;
        if (carrier !== undefined && sourceTriangles[t]!.mesh !== carrier) continue;
        const squared: number = closestBarycentric(px, py, pz, corner, k * 9, bary);
        if (squared < bestDistSq || (squared === bestDistSq && t < bestTri)) {
          bestDistSq = squared;
          bestTri = t;
          bestS0 = bary[0];
          bestS1 = bary[1];
          bestS2 = bary[2];
        }
      }
    }

    visit(0);
    // Keep the original first corner fallback for a collapsed slice.
    if (bestTri < 0)
      bestTri = carrier === undefined ? 0 : sourceTriangles.findIndex(
        (triangle: ILinkSurfaceTriangle): boolean => triangle.mesh === carrier,
      );
    result[v] = {
      triangle: sourceTriangles[bestTri]!,
      shares: [bestS0, bestS1, bestS2],
    };
  }
  return result;
}

interface IAnchor {
  readonly triangle: ILinkSurfaceTriangle;
  readonly shares: readonly [number, number, number];
}

/**
 * Closest point on a 3D triangle to `P`, writing barycentric shares into `out`
 * and returning squared distance.
 *
 * @reference C. Ericson, "Real-Time Collision Detection", Morgan Kaufmann 2004,
 *   Section 5.1.5: closest point on triangle to point
 */
function closestBarycentric(
  px: number,
  py: number,
  pz: number,
  coords: Float64Array,
  base: number,
  out: [number, number, number],
): number {
  const ax: number = coords[base]!;
  const ay: number = coords[base + 1]!;
  const az: number = coords[base + 2]!;
  const abx: number = coords[base + 3]! - ax;
  const aby: number = coords[base + 4]! - ay;
  const abz: number = coords[base + 5]! - az;
  const acx: number = coords[base + 6]! - ax;
  const acy: number = coords[base + 7]! - ay;
  const acz: number = coords[base + 8]! - az;
  const apx: number = px - ax;
  const apy: number = py - ay;
  const apz: number = pz - az;

  const d1: number = abx * apx + aby * apy + abz * apz;
  const d2: number = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) {
    out[0] = 1;
    out[1] = 0;
    out[2] = 0;
    return apx * apx + apy * apy + apz * apz;
  }

  const bpx: number = px - coords[base + 3]!;
  const bpy: number = py - coords[base + 4]!;
  const bpz: number = pz - coords[base + 5]!;
  const d3: number = abx * bpx + aby * bpy + abz * bpz;
  const d4: number = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) {
    out[0] = 0;
    out[1] = 1;
    out[2] = 0;
    return bpx * bpx + bpy * bpy + bpz * bpz;
  }

  const vc: number = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v: number = d1 / (d1 - d3);
    out[0] = 1 - v;
    out[1] = v;
    out[2] = 0;
    const dx: number = px - (ax + v * abx);
    const dy: number = py - (ay + v * aby);
    const dz: number = pz - (az + v * abz);
    return dx * dx + dy * dy + dz * dz;
  }

  const cpx: number = px - coords[base + 6]!;
  const cpy: number = py - coords[base + 7]!;
  const cpz: number = pz - coords[base + 8]!;
  const d5: number = abx * cpx + aby * cpy + abz * cpz;
  const d6: number = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) {
    out[0] = 0;
    out[1] = 0;
    out[2] = 1;
    return cpx * cpx + cpy * cpy + cpz * cpz;
  }

  const vb: number = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w: number = d2 / (d2 - d6);
    out[0] = 1 - w;
    out[1] = 0;
    out[2] = w;
    const dx: number = px - (ax + w * acx);
    const dy: number = py - (ay + w * acy);
    const dz: number = pz - (az + w * acz);
    return dx * dx + dy * dy + dz * dz;
  }

  const va: number = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w: number = (d4 - d3) / (d4 - d3 + (d5 - d6));
    out[0] = 0;
    out[1] = 1 - w;
    out[2] = w;
    const dx: number = px -
      (coords[base +
      3]! +
      w * (coords[base +
      6]! -
      coords[base +
      3]!));
    const dy: number = py -
      (coords[base +
      4]! +
      w * (coords[base +
      7]! -
      coords[base +
      4]!));
    const dz: number = pz -
      (coords[base +
      5]! +
      w * (coords[base +
      8]! -
      coords[base +
      5]!));
    return dx * dx + dy * dy + dz * dz;
  }

  const denom: number = 1 / (va + vb + vc);
  const v: number = vb * denom;
  const w: number = vc * denom;
  out[0] = 1 - v - w;
  out[1] = v;
  out[2] = w;
  const dx: number = px - (ax + v * abx + w * acx);
  const dy: number = py - (ay + v * aby + w * acy);
  const dz: number = pz - (az + v * abz + w * acz);
  return dx * dx + dy * dy + dz * dz;
}
