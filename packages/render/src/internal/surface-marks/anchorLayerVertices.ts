import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ILinkSurfaceTriangle } from "./ILinkSurfaceTriangle";

/**
 * Anchor every vertex of a subdivided layer mesh back to the nearest input
 * triangle of its link surface with exact barycentric coordinates.
 *
 * `AutoMovieGeometrySurfaceLayer.prepare` welds and edge-subdivides the input
 * triangles without moving them off the input surface, so every output vertex
 * lies on an input triangle and inherits its carrier mesh and weights.
 */
export function anchorLayerVertices(
  sourcePositions: readonly number[],
  sourceIndices: readonly number[],
  sourceTriangles: readonly ILinkSurfaceTriangle[],
  targetPositions: Float64Array,
): readonly {
  readonly triangle: ILinkSurfaceTriangle;
  readonly shares: readonly [number, number, number];
}[] {
  const triCount: number = sourceTriangles.length;
  const vertexCount: number = targetPositions.length / 3;
  if (triCount === 0 || vertexCount === 0) return [];

  // Cache triangle corner coordinates and AABBs once.
  const coords: Float64Array = new Float64Array(triCount * 9);
  const bounds: Float64Array = new Float64Array(triCount * 6);
  let edgeSum: number = 0;
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  for (let t: number = 0; t < triCount; ++t) {
    const i0: number = sourceIndices[3 * t]! * 3;
    const i1: number = sourceIndices[3 * t + 1]! * 3;
    const i2: number = sourceIndices[3 * t + 2]! * 3;
    const ax: number = sourcePositions[i0]!;
    const ay: number = sourcePositions[i0 + 1]!;
    const az: number = sourcePositions[i0 + 2]!;
    const bx: number = sourcePositions[i1]!;
    const by: number = sourcePositions[i1 + 1]!;
    const bz: number = sourcePositions[i1 + 2]!;
    const cx: number = sourcePositions[i2]!;
    const cy: number = sourcePositions[i2 + 1]!;
    const cz: number = sourcePositions[i2 + 2]!;
    const base: number = t * 9;
    coords[base] = ax;
    coords[base + 1] = ay;
    coords[base + 2] = az;
    coords[base + 3] = bx;
    coords[base + 4] = by;
    coords[base + 5] = bz;
    coords[base + 6] = cx;
    coords[base + 7] = cy;
    coords[base + 8] = cz;
    const bBase: number = t * 6;
    const loX: number = Math.min(ax, bx, cx);
    const loY: number = Math.min(ay, by, cy);
    const loZ: number = Math.min(az, bz, cz);
    const hiX: number = Math.max(ax, bx, cx);
    const hiY: number = Math.max(ay, by, cy);
    const hiZ: number = Math.max(az, bz, cz);
    bounds[bBase] = loX;
    bounds[bBase + 1] = loY;
    bounds[bBase + 2] = loZ;
    bounds[bBase + 3] = hiX;
    bounds[bBase + 4] = hiY;
    bounds[bBase + 5] = hiZ;
    if (loX < minX) minX = loX;
    if (loY < minY) minY = loY;
    if (loZ < minZ) minZ = loZ;
    if (hiX > maxX) maxX = hiX;
    if (hiY > maxY) maxY = hiY;
    if (hiZ > maxZ) maxZ = hiZ;
    edgeSum +=
      AutoMovieGeometryMath.hypot(bx - ax, by - ay, bz - az) +
      AutoMovieGeometryMath.hypot(cx - bx, cy - by, cz - bz) +
      AutoMovieGeometryMath.hypot(ax - cx, ay - cy, az - cz);
  }

  // Use a uniform spatial grid with collision-free 48-bit integer cell keys
  // for large surfaces so lookup stays O(1) per vertex with zero string allocs.
  const useGrid: boolean = triCount > 32;
  const span: number = Math.max(maxX - minX, maxY - minY, maxZ - minZ);
  const cellSize: number = Math.max(
    edgeSum / (triCount * 3),
    span / 65535,
    1e-4,
  );
  const invCell: number = 1 / cellSize;
  const maxGx: number = Math.floor((maxX - minX) * invCell);
  const maxGy: number = Math.floor((maxY - minY) * invCell);
  const maxGz: number = Math.floor((maxZ - minZ) * invCell);
  const grid: Map<number, number[]> = new Map();
  if (useGrid) {
    for (let t: number = 0; t < triCount; ++t) {
      const b: number = t * 6;
      const x0: number = Math.floor((bounds[b]! - minX) * invCell);
      const y0: number = Math.floor((bounds[b + 1]! - minY) * invCell);
      const z0: number = Math.floor((bounds[b + 2]! - minZ) * invCell);
      const x1: number = Math.floor((bounds[b + 3]! - minX) * invCell);
      const y1: number = Math.floor((bounds[b + 4]! - minY) * invCell);
      const z1: number = Math.floor((bounds[b + 5]! - minZ) * invCell);
      for (let gx: number = x0; gx <= x1; ++gx) {
        const kx: number = gx * 4294967296;
        for (let gy: number = y0; gy <= y1; ++gy) {
          const kxy: number = kx + gy * 65536;
          for (let gz: number = z0; gz <= z1; ++gz) {
            const key: number = kxy + gz;
            const bucket: number[] | undefined = grid.get(key);
            if (bucket === undefined) grid.set(key, [t]);
            else bucket.push(t);
          }
        }
      }
    }
  }

  const result: {
    readonly triangle: ILinkSurfaceTriangle;
    readonly shares: readonly [number, number, number];
  }[] = new Array(vertexCount);
  const bary: [number, number, number] = [1, 0, 0];

  for (let v: number = 0; v < vertexCount; ++v) {
    const px: number = targetPositions[3 * v]!;
    const py: number = targetPositions[3 * v + 1]!;
    const pz: number = targetPositions[3 * v + 2]!;
    let bestTri: number = 0;
    let bestDistSq: number = Infinity;
    let bestS0: number = 1;
    let bestS1: number = 0;
    let bestS2: number = 0;

    function testTriangle(t: number): void {
      const b: number = t * 6;
      const dx: number =
        px < bounds[b]!
          ? bounds[b]! - px
          : px > bounds[b + 3]!
            ? px - bounds[b + 3]!
            : 0;
      const dy: number =
        py < bounds[b + 1]!
          ? bounds[b + 1]! - py
          : py > bounds[b + 4]!
            ? py - bounds[b + 4]!
            : 0;
      const dz: number =
        pz < bounds[b + 2]!
          ? bounds[b + 2]! - pz
          : pz > bounds[b + 5]!
            ? pz - bounds[b + 5]!
            : 0;
      if (dx * dx + dy * dy + dz * dz >= bestDistSq) return;
      const distSq: number = closestBarycentric(
        px,
        py,
        pz,
        coords,
        t * 9,
        bary,
      );
      if (distSq < bestDistSq) {
        bestDistSq = distSq;
        bestTri = t;
        bestS0 = bary[0];
        bestS1 = bary[1];
        bestS2 = bary[2];
      }
    }

    if (useGrid) {
      const gx: number = Math.floor((px - minX) * invCell);
      const gy: number = Math.floor((py - minY) * invCell);
      const gz: number = Math.floor((pz - minZ) * invCell);
      const xLo: number = Math.max(0, gx - 1);
      const xHi: number = Math.min(maxGx, gx + 1);
      const yLo: number = Math.max(0, gy - 1);
      const yHi: number = Math.min(maxGy, gy + 1);
      const zLo: number = Math.max(0, gz - 1);
      const zHi: number = Math.min(maxGz, gz + 1);
      for (let nx: number = xLo; nx <= xHi; ++nx) {
        const kx: number = nx * 4294967296;
        for (let ny: number = yLo; ny <= yHi; ++ny) {
          const kxy: number = kx + ny * 65536;
          for (let nz: number = zLo; nz <= zHi; ++nz) {
            const bucket: number[] | undefined = grid.get(kxy + nz);
            if (bucket !== undefined) for (const t of bucket) testTriangle(t);
          }
        }
      }
    }
    if (!useGrid || bestDistSq > 1e-8) {
      for (let t: number = 0; t < triCount; ++t) testTriangle(t);
    }

    result[v] = {
      triangle: sourceTriangles[bestTri]!,
      shares: [bestS0, bestS1, bestS2],
    };
  }
  return result;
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
