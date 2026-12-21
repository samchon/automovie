import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

import type { IndexedClothFeature } from "../soft-body-contact/IndexedClothFeature";
import type { IGarmentObstacle } from "./IGarmentObstacle";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

const BLOCK_TRIS: number = 64;
const SUPER_BLOCKS: number = 8;
const VOX_X: number = 32;
const VOX_Y: number = 64;
const VOX_Z: number = 32;

interface IPackedClothTree {
  readonly count: number;
  readonly leaves: number;
  readonly bounds: Float64Array;
  readonly after: Uint32Array;
  readonly refit: (
    positions: Float64Array,
    ends: Float64Array,
    sweep: boolean,
    gap: number,
  ) => void;
}

/**
 * Zero-rebuild two-level stationary obstacle traversal for high-resolution
 * wearer skins (millions of triangles).
 *
 * Level 1 stores packed obstacle triangle indices and a 2-level block AABB
 * hierarchy (64-triangle blocks grouped into 512-triangle super-blocks), built
 * once in `O(T)` time with zero per-triangle JS arrays.
 *
 * On each `visit`, builds tiny cloth BVHs (`freePoints`, `freeFaces`,
 * `looseEdges`) plus an L1-resident `32 x 64 x 32` cloth occupancy bitset
 * padded by `outer`, then streams only the overlapping stationary obstacle
 * triangles, vertices, and deduplicated edges against the cloth BVHs. Every
 * candidate pair within `outer` is visited with zero skin-tree rebuilds and
 * zero per-iteration heap allocations.
 */
export function prepareStationaryObstacleIndex(props: {
  readonly count: number;
  readonly totalVerts: number;
  readonly freePoints: readonly IndexedClothFeature[];
  readonly freeFaces: readonly IndexedClothFeature[];
  readonly looseEdges: readonly IndexedClothFeature[];
  readonly looseEdgeScales: readonly number[];
  readonly obstacles: readonly IGarmentObstacle[];
  readonly positions: Float64Array;
  readonly ends: Float64Array;
  readonly clearances: Float64Array;
  readonly outer: number;
}): {
  readonly visit: (
    sweep: boolean,
    accept: (
      edges: boolean,
      a: number,
      b: number,
      c: number,
      d: number,
      offset: number,
      parallel: number,
    ) => void,
    onChunk?: () => void,
  ) => void;
} {
  const {
    count,
    totalVerts,
    freePoints,
    freeFaces,
    looseEdges,
    looseEdgeScales,
    obstacles,
    positions,
    ends,
    clearances,
    outer,
  } = props;

  let totalTris: number = 0;
  for (let i: number = 0; i < obstacles.length; ++i) {
    totalTris += Math.floor(obstacles[i]!.indices.length / 3);
  }
  const triVerts: Uint32Array = new Uint32Array(3 * totalTris);
  let vOffset: number = count;
  let tWrite: number = 0;
  for (let oi: number = 0; oi < obstacles.length; ++oi) {
    const obs: IGarmentObstacle = obstacles[oi]!;
    const idx = obs.indices;
    for (let i: number = 0; i + 2 < idx.length; i += 3) {
      triVerts[tWrite] = vOffset + idx[i]!;
      triVerts[tWrite + 1] = vOffset + idx[i + 1]!;
      triVerts[tWrite + 2] = vOffset + idx[i + 2]!;
      tWrite += 3;
    }
    vOffset += Math.floor(obs.positions.length / 3);
  }

  const numBlocks: number = Math.ceil(totalTris / BLOCK_TRIS);
  const blockBounds: Float64Array = new Float64Array(6 * numBlocks);
  for (let b: number = 0; b < numBlocks; ++b) {
    const tStart: number = b * BLOCK_TRIS;
    const tEnd: number = tStart + BLOCK_TRIS < totalTris ? tStart + BLOCK_TRIS : totalTris;
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;
    for (let t: number = tStart; t < tEnd; ++t) {
      const t3: number = 3 * t;
      for (let k: number = 0; k < 3; ++k) {
        const p3: number = 3 * triVerts[t3 + k]!;
        const x: number = positions[p3]!;
        const y: number = positions[p3 + 1]!;
        const z: number = positions[p3 + 2]!;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      }
    }
    const b6: number = 6 * b;
    blockBounds[b6] = minX;
    blockBounds[b6 + 1] = minY;
    blockBounds[b6 + 2] = minZ;
    blockBounds[b6 + 3] = maxX;
    blockBounds[b6 + 4] = maxY;
    blockBounds[b6 + 5] = maxZ;
  }

  const numSupers: number = Math.ceil(numBlocks / SUPER_BLOCKS);
  const superBounds: Float64Array = new Float64Array(6 * numSupers);
  for (let s: number = 0; s < numSupers; ++s) {
    const bStart: number = s * SUPER_BLOCKS;
    const bEnd: number = bStart + SUPER_BLOCKS < numBlocks ? bStart + SUPER_BLOCKS : numBlocks;
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;
    for (let b: number = bStart; b < bEnd; ++b) {
      const b6: number = 6 * b;
      const x0: number = blockBounds[b6]!;
      const y0: number = blockBounds[b6 + 1]!;
      const z0: number = blockBounds[b6 + 2]!;
      const x1: number = blockBounds[b6 + 3]!;
      const y1: number = blockBounds[b6 + 4]!;
      const z1: number = blockBounds[b6 + 5]!;
      if (x0 < minX) minX = x0;
      if (y0 < minY) minY = y0;
      if (z0 < minZ) minZ = z0;
      if (x1 > maxX) maxX = x1;
      if (y1 > maxY) maxY = y1;
      if (z1 > maxZ) maxZ = z1;
    }
    const s6: number = 6 * s;
    superBounds[s6] = minX;
    superBounds[s6 + 1] = minY;
    superBounds[s6 + 2] = minZ;
    superBounds[s6 + 3] = maxX;
    superBounds[s6 + 4] = maxY;
    superBounds[s6 + 5] = maxZ;
  }

  const freePointIds: Int32Array = new Int32Array(freePoints.length);
  for (let i: number = 0; i < freePoints.length; ++i) freePointIds[i] = freePoints[i]![0]!;
  const freeFaceVerts: Int32Array = new Int32Array(3 * freeFaces.length);
  for (let i: number = 0; i < freeFaces.length; ++i) {
    const f: IndexedClothFeature = freeFaces[i]!;
    freeFaceVerts[3 * i] = f[0]!;
    freeFaceVerts[3 * i + 1] = f[1]!;
    freeFaceVerts[3 * i + 2] = f[2]!;
  }
  const looseEdgeVerts: Int32Array = new Int32Array(2 * looseEdges.length);
  const looseEdgeScaleArr: Float64Array = new Float64Array(looseEdges.length);
  for (let i: number = 0; i < looseEdges.length; ++i) {
    const e: IndexedClothFeature = looseEdges[i]!;
    looseEdgeVerts[2 * i] = e[0]!;
    looseEdgeVerts[2 * i + 1] = e[1]!;
    looseEdgeScaleArr[i] = looseEdgeScales[i]!;
  }

  const pointTree: IPackedClothTree = createPackedClothTree(freePoints);
  const faceTree: IPackedClothTree = createPackedClothTree(freeFaces);
  const edgeTree: IPackedClothTree = createPackedClothTree(looseEdges);

  const voxelBits: Uint32Array = new Uint32Array((VOX_X * VOX_Y * VOX_Z) >>> 5);
  const pointMark: Uint32Array = new Uint32Array(totalVerts);
  let visitGen: number = 0;

  // Generation-stamped open-addressed flat hash set for active skin edges.
  let edgeHashCap: number = 4096;
  let edgeHashMask: number = edgeHashCap - 1;
  let edgeHashKeys: Float64Array = new Float64Array(edgeHashCap);
  let edgeHashStamps: Uint32Array = new Uint32Array(edgeHashCap);
  let edgeHashCount: number = 0;

  function rehashEdges(nextCap: number, stamp: number): void {
    const oldKeys: Float64Array = edgeHashKeys;
    const oldStamps: Uint32Array = edgeHashStamps;
    const oldCap: number = edgeHashCap;
    edgeHashCap = nextCap;
    edgeHashMask = nextCap - 1;
    edgeHashKeys = new Float64Array(nextCap);
    edgeHashStamps = new Uint32Array(nextCap);
    for (let i: number = 0; i < oldCap; ++i) {
      if (oldStamps[i] !== stamp) continue;
      const key: number = oldKeys[i]!;
      const lo: number = Math.floor(key / totalVerts);
      const hi: number = key - lo * totalVerts;
      let h: number = ((Math.imul(lo, 73856093) ^ Math.imul(hi, 19349663)) >>> 0) & edgeHashMask;
      while (edgeHashStamps[h] === stamp) h = (h + 1) & edgeHashMask;
      edgeHashStamps[h] = stamp;
      edgeHashKeys[h] = key;
    }
  }

  function admitEdge(lo: number, hi: number, stamp: number): boolean {
    const key: number = lo * totalVerts + hi;
    let h: number = ((Math.imul(lo, 73856093) ^ Math.imul(hi, 19349663)) >>> 0) & edgeHashMask;
    while (edgeHashStamps[h] === stamp) {
      if (edgeHashKeys[h] === key) return false;
      h = (h + 1) & edgeHashMask;
    }
    if ((edgeHashCount + 1) * 2 >= edgeHashCap) {
      rehashEdges(edgeHashCap * 2, stamp);
      h = ((Math.imul(lo, 73856093) ^ Math.imul(hi, 19349663)) >>> 0) & edgeHashMask;
      while (edgeHashStamps[h] === stamp) h = (h + 1) & edgeHashMask;
    }
    edgeHashStamps[h] = stamp;
    edgeHashKeys[h] = key;
    ++edgeHashCount;
    return true;
  }

  function hasMarkedVoxel(
    ix0: number,
    ix1: number,
    iy0: number,
    iy1: number,
    iz0: number,
    iz1: number,
  ): boolean {
    for (let ix: number = ix0; ix <= ix1; ++ix) {
      const xOff: number = ix * VOX_Y * VOX_Z;
      for (let iy: number = iy0; iy <= iy1; ++iy) {
        const xyOff: number = xOff + iy * VOX_Z;
        for (let iz: number = iz0; iz <= iz1; ++iz) {
          const bit: number = xyOff + iz;
          if ((voxelBits[bit >>> 5]! & (1 << (bit & 31))) !== 0) return true;
        }
      }
    }
    return false;
  }

  return {
    visit: (sweep, accept, onChunk): void => {
      if (totalTris === 0 || freeFaces.length === 0) return;

      // Refit the tiny cloth BVHs padded by `outer` so queries test raw skin boxes.
      pointTree.refit(positions, ends, sweep, outer);
      faceTree.refit(positions, ends, sweep, outer);
      edgeTree.refit(positions, ends, sweep, outer);

      // The root of `faceTree` already bounds every free cloth face (and thus
      // every free point and loose edge) padded by `outer`.
      const fBounds: Float64Array = faceTree.bounds;
      const gMinX: number = fBounds[6]!;
      const gMinY: number = fBounds[7]!;
      const gMinZ: number = fBounds[8]!;
      const gMaxX: number = fBounds[9]!;
      const gMaxY: number = fBounds[10]!;
      const gMaxZ: number = fBounds[11]!;
      const invX: number = gMaxX > gMinX ? VOX_X / (gMaxX - gMinX) : 0;
      const invY: number = gMaxY > gMinY ? VOX_Y / (gMaxY - gMinY) : 0;
      const invZ: number = gMaxZ > gMinZ ? VOX_Z / (gMaxZ - gMinZ) : 0;

      // Stamp every voxel covered by any free cloth face's padded leaf box.
      voxelBits.fill(0);
      const fLeaves: number = faceTree.leaves;
      for (let i: number = 0; i < faceTree.count; ++i) {
        const base: number = 6 * (fLeaves + i);
        const ix0: number = clampVoxel(Math.floor((fBounds[base]! - gMinX) * invX), VOX_X);
        const ix1: number = clampVoxel(Math.floor((fBounds[base + 3]! - gMinX) * invX), VOX_X);
        const iy0: number = clampVoxel(Math.floor((fBounds[base + 1]! - gMinY) * invY), VOX_Y);
        const iy1: number = clampVoxel(Math.floor((fBounds[base + 4]! - gMinY) * invY), VOX_Y);
        const iz0: number = clampVoxel(Math.floor((fBounds[base + 2]! - gMinZ) * invZ), VOX_Z);
        const iz1: number = clampVoxel(Math.floor((fBounds[base + 5]! - gMinZ) * invZ), VOX_Z);
        for (let ix: number = ix0; ix <= ix1; ++ix) {
          const xOff: number = ix * VOX_Y * VOX_Z;
          for (let iy: number = iy0; iy <= iy1; ++iy) {
            const xyOff: number = xOff + iy * VOX_Z;
            for (let iz: number = iz0; iz <= iz1; ++iz) {
              const bit: number = xyOff + iz;
              voxelBits[bit >>> 5]! |= 1 << (bit & 31);
            }
          }
        }
      }

      if (visitGen === 0xffffffff) {
        pointMark.fill(0);
        edgeHashStamps.fill(0);
        visitGen = 0;
      }
      const stamp: number = ++visitGen;
      edgeHashCount = 0;

      const pBounds: Float64Array = pointTree.bounds;
      const pAfter: Uint32Array = pointTree.after;
      const pLeaves: number = pointTree.leaves;
      const pCount: number = pointTree.count;

      const fAfter: Uint32Array = faceTree.after;
      const fCount: number = faceTree.count;

      const eBounds: Float64Array = edgeTree.bounds;
      const eAfter: Uint32Array = edgeTree.after;
      const eLeaves: number = edgeTree.leaves;
      const eCount: number = edgeTree.count;

      const queryPointTree = (
        x0: number, y0: number, z0: number,
        x1: number, y1: number, z1: number,
        v0: number, v1: number, v2: number, clearance: number,
      ): void => {
        if (pCount === 0) return;
        let node: number = 1;
        while (node !== 0) {
          const base: number = 6 * node;
          if (
            x0 <= pBounds[base + 3]! && pBounds[base]! <= x1 &&
            y0 <= pBounds[base + 4]! && pBounds[base + 1]! <= y1 &&
            z0 <= pBounds[base + 5]! && pBounds[base + 2]! <= z1
          ) {
            if (node < pLeaves) {
              node *= 2;
              continue;
            }
            const slot: number = node - pLeaves;
            if (slot < pCount) {
              accept(false, freePointIds[slot]!, v0, v1, v2, clearance, 0);
            }
          }
          node = pAfter[node]!;
        }
      };

      const queryFaceTree = (
        vx: number, vy: number, vz: number, v: number, clearance: number,
      ): void => {
        let node: number = 1;
        while (node !== 0) {
          const base: number = 6 * node;
          if (
            vx <= fBounds[base + 3]! && fBounds[base]! <= vx &&
            vy <= fBounds[base + 4]! && fBounds[base + 1]! <= vy &&
            vz <= fBounds[base + 5]! && fBounds[base + 2]! <= vz
          ) {
            if (node < fLeaves) {
              node *= 2;
              continue;
            }
            const slot: number = node - fLeaves;
            if (slot < fCount) {
              const f3: number = 3 * slot;
              accept(
                false,
                v,
                freeFaceVerts[f3]!,
                freeFaceVerts[f3 + 1]!,
                freeFaceVerts[f3 + 2]!,
                clearance,
                0,
              );
            }
          }
          node = fAfter[node]!;
        }
      };

      const queryEdgeTree = (
        ax: number, ay: number, az: number,
        bx: number, by: number, bz: number,
        lo: number, hi: number, clearance: number,
      ): void => {
        if (eCount === 0) return;
        const x0: number = ax < bx ? ax : bx;
        const x1: number = ax > bx ? ax : bx;
        const y0: number = ay < by ? ay : by;
        const y1: number = ay > by ? ay : by;
        const z0: number = az < bz ? az : bz;
        const z1: number = az > bz ? az : bz;
        const dx: number = ax - bx;
        const dy: number = ay - by;
        const dz: number = az - bz;
        const skinLenSq: number = dx * dx + dy * dy + dz * dz;
        let node: number = 1;
        while (node !== 0) {
          const base: number = 6 * node;
          if (
            x0 <= eBounds[base + 3]! && eBounds[base]! <= x1 &&
            y0 <= eBounds[base + 4]! && eBounds[base + 1]! <= y1 &&
            z0 <= eBounds[base + 5]! && eBounds[base + 2]! <= z1
          ) {
            if (node < eLeaves) {
              node *= 2;
              continue;
            }
            const slot: number = node - eLeaves;
            if (slot < eCount) {
              const e2: number = 2 * slot;
              accept(
                true,
                looseEdgeVerts[e2]!,
                looseEdgeVerts[e2 + 1]!,
                lo,
                hi,
                clearance,
                looseEdgeScaleArr[slot]! * skinLenSq,
              );
            }
          }
          node = eAfter[node]!;
        }
      };

      for (let s: number = 0; s < numSupers; ++s) {
        const s6: number = 6 * s;
        if (
          superBounds[s6 + 3]! < gMinX || superBounds[s6]! > gMaxX ||
          superBounds[s6 + 4]! < gMinY || superBounds[s6 + 1]! > gMaxY ||
          superBounds[s6 + 5]! < gMinZ || superBounds[s6 + 2]! > gMaxZ
        ) {
          continue;
        }
        const bStart: number = s * SUPER_BLOCKS;
        const bEnd: number = bStart + SUPER_BLOCKS < numBlocks ? bStart + SUPER_BLOCKS : numBlocks;
        for (let b: number = bStart; b < bEnd; ++b) {
          const b6: number = 6 * b;
          const bx0: number = blockBounds[b6]!;
          const by0: number = blockBounds[b6 + 1]!;
          const bz0: number = blockBounds[b6 + 2]!;
          const bx1: number = blockBounds[b6 + 3]!;
          const by1: number = blockBounds[b6 + 4]!;
          const bz1: number = blockBounds[b6 + 5]!;
          if (
            bx1 < gMinX || bx0 > gMaxX ||
            by1 < gMinY || by0 > gMaxY ||
            bz1 < gMinZ || bz0 > gMaxZ
          ) {
            continue;
          }
          if (
            !hasMarkedVoxel(
              clampVoxel(Math.floor((bx0 - gMinX) * invX), VOX_X),
              clampVoxel(Math.floor((bx1 - gMinX) * invX), VOX_X),
              clampVoxel(Math.floor((by0 - gMinY) * invY), VOX_Y),
              clampVoxel(Math.floor((by1 - gMinY) * invY), VOX_Y),
              clampVoxel(Math.floor((bz0 - gMinZ) * invZ), VOX_Z),
              clampVoxel(Math.floor((bz1 - gMinZ) * invZ), VOX_Z),
            )
          ) {
            continue;
          }

          const tStart: number = b * BLOCK_TRIS;
          const tEnd: number = tStart + BLOCK_TRIS < totalTris ? tStart + BLOCK_TRIS : totalTris;
          for (let t: number = tStart; t < tEnd; ++t) {
            const t3: number = 3 * t;
            const v0: number = triVerts[t3]!;
            const v1: number = triVerts[t3 + 1]!;
            const v2: number = triVerts[t3 + 2]!;
            const p0: number = 3 * v0;
            const p1: number = 3 * v1;
            const p2: number = 3 * v2;
            const x0: number = positions[p0]!;
            const x1: number = positions[p1]!;
            const x2: number = positions[p2]!;
            const tMinX: number = x0 < x1 ? (x0 < x2 ? x0 : x2) : (x1 < x2 ? x1 : x2);
            const tMaxX: number = x0 > x1 ? (x0 > x2 ? x0 : x2) : (x1 > x2 ? x1 : x2);
            if (tMaxX < gMinX || tMinX > gMaxX) continue;
            const y0: number = positions[p0 + 1]!;
            const y1: number = positions[p1 + 1]!;
            const y2: number = positions[p2 + 1]!;
            const tMinY: number = y0 < y1 ? (y0 < y2 ? y0 : y2) : (y1 < y2 ? y1 : y2);
            const tMaxY: number = y0 > y1 ? (y0 > y2 ? y0 : y2) : (y1 > y2 ? y1 : y2);
            if (tMaxY < gMinY || tMinY > gMaxY) continue;
            const z0: number = positions[p0 + 2]!;
            const z1: number = positions[p1 + 2]!;
            const z2: number = positions[p2 + 2]!;
            const tMinZ: number = z0 < z1 ? (z0 < z2 ? z0 : z2) : (z1 < z2 ? z1 : z2);
            const tMaxZ: number = z0 > z1 ? (z0 > z2 ? z0 : z2) : (z1 > z2 ? z1 : z2);
            if (tMaxZ < gMinZ || tMinZ > gMaxZ) continue;
            if (
              !hasMarkedVoxel(
                clampVoxel(Math.floor((tMinX - gMinX) * invX), VOX_X),
                clampVoxel(Math.floor((tMaxX - gMinX) * invX), VOX_X),
                clampVoxel(Math.floor((tMinY - gMinY) * invY), VOX_Y),
                clampVoxel(Math.floor((tMaxY - gMinY) * invY), VOX_Y),
                clampVoxel(Math.floor((tMinZ - gMinZ) * invZ), VOX_Z),
                clampVoxel(Math.floor((tMaxZ - gMinZ) * invZ), VOX_Z),
              )
            ) {
              continue;
            }

            const clearance: number = clearances[v0]!;
            queryPointTree(tMinX, tMinY, tMinZ, tMaxX, tMaxY, tMaxZ, v0, v1, v2, clearance);

            if (pointMark[v0] !== stamp) {
              pointMark[v0] = stamp;
              queryFaceTree(x0, y0, z0, v0, clearance);
            }
            if (pointMark[v1] !== stamp) {
              pointMark[v1] = stamp;
              queryFaceTree(x1, y1, z1, v1, clearances[v1]!);
            }
            if (pointMark[v2] !== stamp) {
              pointMark[v2] = stamp;
              queryFaceTree(x2, y2, z2, v2, clearances[v2]!);
            }

            const e0a: number = v0 < v1 ? v0 : v1;
            const e0b: number = v0 < v1 ? v1 : v0;
            if (admitEdge(e0a, e0b, stamp)) {
              queryEdgeTree(x0, y0, z0, x1, y1, z1, e0a, e0b, clearances[e0a]!);
            }
            const e1a: number = v1 < v2 ? v1 : v2;
            const e1b: number = v1 < v2 ? v2 : v1;
            if (admitEdge(e1a, e1b, stamp)) {
              queryEdgeTree(x1, y1, z1, x2, y2, z2, e1a, e1b, clearances[e1a]!);
            }
            const e2a: number = v2 < v0 ? v2 : v0;
            const e2b: number = v2 < v0 ? v0 : v2;
            if (admitEdge(e2a, e2b, stamp)) {
              queryEdgeTree(x2, y2, z2, x0, y0, z0, e2a, e2b, clearances[e2a]!);
            }
          }
          onChunk?.();
        }
      }
    },
  };
}

function createPackedClothTree(features: readonly IndexedClothFeature[]): IPackedClothTree {
  const count: number = features.length;
  const leaves: number = count === 0 ? 1 : powBinary64(2, Math.ceil(Math.log2(count)));
  const after: Uint32Array = new Uint32Array(2 * leaves);
  for (let node: number = 1; node < leaves; ++node) {
    after[2 * node] = 2 * node + 1;
    after[2 * node + 1] = after[node]!;
  }
  const bounds: Float64Array = new Float64Array(12 * leaves);
  const arity: number = count > 0 ? features[0]!.length : 0;
  const verts: Int32Array = new Int32Array(count * arity);
  for (let i: number = 0; i < count; ++i) {
    const f: IndexedClothFeature = features[i]!;
    for (let k: number = 0; k < arity; ++k) verts[i * arity + k] = f[k]!;
  }

  return {
    count,
    leaves,
    bounds,
    after,
    refit: (positions, ends, sweep, gap): void => {
      for (let slot: number = 0; slot < count; ++slot) {
        const base: number = 6 * (leaves + slot);
        const vOff: number = slot * arity;
        const first: number = 3 * verts[vOff]!;
        let minX: number = positions[first]!;
        let maxX: number = minX;
        let minY: number = positions[first + 1]!;
        let maxY: number = minY;
        let minZ: number = positions[first + 2]!;
        let maxZ: number = minZ;
        if (sweep) {
          const ex: number = ends[first]!;
          const ey: number = ends[first + 1]!;
          const ez: number = ends[first + 2]!;
          if (ex < minX) minX = ex;
          if (ex > maxX) maxX = ex;
          if (ey < minY) minY = ey;
          if (ey > maxY) maxY = ey;
          if (ez < minZ) minZ = ez;
          if (ez > maxZ) maxZ = ez;
        }
        for (let k: number = 1; k < arity; ++k) {
          const at: number = 3 * verts[vOff + k]!;
          const px: number = positions[at]!;
          const py: number = positions[at + 1]!;
          const pz: number = positions[at + 2]!;
          if (px < minX) minX = px;
          if (px > maxX) maxX = px;
          if (py < minY) minY = py;
          if (py > maxY) maxY = py;
          if (pz < minZ) minZ = pz;
          if (pz > maxZ) maxZ = pz;
          if (sweep) {
            const ex: number = ends[at]!;
            const ey: number = ends[at + 1]!;
            const ez: number = ends[at + 2]!;
            if (ex < minX) minX = ex;
            if (ex > maxX) maxX = ex;
            if (ey < minY) minY = ey;
            if (ey > maxY) maxY = ey;
            if (ez < minZ) minZ = ez;
            if (ez > maxZ) maxZ = ez;
          }
        }
        // Symmetrically pad the cloth feature box by `gap` so raw skin boxes can query it.
        bounds[base] = minX - gap;
        bounds[base + 1] = minY - gap;
        bounds[base + 2] = minZ - gap;
        bounds[base + 3] = maxX + gap;
        bounds[base + 4] = maxY + gap;
        bounds[base + 5] = maxZ + gap;
      }
      for (let slot: number = count; slot < leaves; ++slot) {
        const base: number = 6 * (leaves + slot);
        bounds[base] = Infinity;
        bounds[base + 1] = Infinity;
        bounds[base + 2] = Infinity;
        bounds[base + 3] = -Infinity;
        bounds[base + 4] = -Infinity;
        bounds[base + 5] = -Infinity;
      }
      for (let node: number = leaves - 1; node > 0; --node) {
        const base: number = 6 * node;
        const left: number = 2 * base;
        const right: number = left + 6;
        const l0: number = bounds[left]!;
        const r0: number = bounds[right]!;
        bounds[base] = l0 < r0 ? l0 : r0;
        const l1: number = bounds[left + 1]!;
        const r1: number = bounds[right + 1]!;
        bounds[base + 1] = l1 < r1 ? l1 : r1;
        const l2: number = bounds[left + 2]!;
        const r2: number = bounds[right + 2]!;
        bounds[base + 2] = l2 < r2 ? l2 : r2;
        const l3: number = bounds[left + 3]!;
        const r3: number = bounds[right + 3]!;
        bounds[base + 3] = l3 > r3 ? l3 : r3;
        const l4: number = bounds[left + 4]!;
        const r4: number = bounds[right + 4]!;
        bounds[base + 4] = l4 > r4 ? l4 : r4;
        const l5: number = bounds[left + 5]!;
        const r5: number = bounds[right + 5]!;
        bounds[base + 5] = l5 > r5 ? l5 : r5;
      }
    },
  };
}

function clampVoxel(index: number, limit: number): number {
  return index < 0 ? 0 : index >= limit ? limit - 1 : index;
}
