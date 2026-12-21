import type { IndexedClothFeature } from "../soft-body-contact/IndexedClothFeature";
import type { IGarmentObstacle } from "./IGarmentObstacle";

const BLOCK_TRIS: number = 64;
const SUPER_BLOCKS: number = 8;
const VOX_X: number = 16;
const VOX_Y: number = 32;
const VOX_Z: number = 16;
const NUM_CELLS: number = VOX_X * VOX_Y * VOX_Z;
const MAX_FEATURE_CELLS: number = 64;

interface IClothGrid {
  readonly count: number;
  readonly bounds: Float64Array;
  readonly cellBoxes: Uint8Array;
  readonly cellCounts: Int32Array;
  readonly cellOffsets: Int32Array;
  readonly cellWrite: Int32Array;
  entries: Int32Array;
  readonly overflow: Int32Array;
  overflowCount: number;
  readonly queryMark: Uint32Array;
  queryGen: number;
}

/**
 * Zero-rebuild two-level stationary obstacle traversal for high-resolution
 * wearer skins (millions of triangles).
 *
 * Level 1 stores packed obstacle triangle indices and a 2-level block AABB
 * hierarchy (64-triangle blocks grouped into 512-triangle super-blocks), built
 * once in `O(T)` time with zero per-triangle JS arrays.
 *
 * On each `visit`, builds reusable L1-resident `16 x 32 x 16` CSR spatial grids
 * over the tiny cloth feature sets (`freePoints`, `freeFaces`, `looseEdges`,
 * padded by `outer`) plus a 1 KB occupancy bitset, hierarchically filters any
 * large swept overflow features against super-block and block AABBs, and uses a
 * single-cell fast path for sub-voxel skin triangles. During `advance()`,
 * shrinks `ends` and re-bins the cloth grids whenever `onChunk` halves the
 * earliest contact time.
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
  readonly steps: Float64Array;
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
    onChunk?: () => number,
    initialLimit?: number,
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
    steps,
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

  const pointGrid: IClothGrid = createClothGrid(freePoints.length);
  const faceGrid: IClothGrid = createClothGrid(freeFaces.length);
  const edgeGrid: IClothGrid = createClothGrid(looseEdges.length);

  // Hierarchical overflow filter scratch lists (super-block -> 64-tri block).
  const sPOver: Int32Array = new Int32Array(freePoints.length);
  const bPOver: Int32Array = new Int32Array(freePoints.length);
  const sFOver: Int32Array = new Int32Array(freeFaces.length);
  const bFOver: Int32Array = new Int32Array(freeFaces.length);
  const sEOver: Int32Array = new Int32Array(looseEdges.length);
  const bEOver: Int32Array = new Int32Array(looseEdges.length);

  const voxelBits: Uint32Array = new Uint32Array(NUM_CELLS >>> 5);
  const pointMark: Uint32Array = new Uint32Array(totalVerts);
  let visitGen: number = 0;

  let edgeHashCap: number = 4096;
  let edgeHashMask: number = edgeHashCap - 1;
  let edgeHashLo: Int32Array = new Int32Array(edgeHashCap);
  let edgeHashHi: Int32Array = new Int32Array(edgeHashCap);
  let edgeHashStamps: Uint32Array = new Uint32Array(edgeHashCap);
  let edgeHashCount: number = 0;

  function rehashEdges(nextCap: number, stamp: number): void {
    const oldLo: Int32Array = edgeHashLo;
    const oldHi: Int32Array = edgeHashHi;
    const oldStamps: Uint32Array = edgeHashStamps;
    const oldCap: number = edgeHashCap;
    edgeHashCap = nextCap;
    edgeHashMask = nextCap - 1;
    edgeHashLo = new Int32Array(nextCap);
    edgeHashHi = new Int32Array(nextCap);
    edgeHashStamps = new Uint32Array(nextCap);
    for (let i: number = 0; i < oldCap; ++i) {
      if (oldStamps[i] !== stamp) continue;
      const lo: number = oldLo[i]!;
      const hi: number = oldHi[i]!;
      let h: number = ((Math.imul(lo, 73856093) ^ Math.imul(hi, 19349663)) >>> 0) & edgeHashMask;
      while (edgeHashStamps[h] === stamp) h = (h + 1) & edgeHashMask;
      edgeHashStamps[h] = stamp;
      edgeHashLo[h] = lo;
      edgeHashHi[h] = hi;
    }
  }

  function admitEdge(lo: number, hi: number, stamp: number): boolean {
    let h: number = ((Math.imul(lo, 73856093) ^ Math.imul(hi, 19349663)) >>> 0) & edgeHashMask;
    while (edgeHashStamps[h] === stamp) {
      if (edgeHashLo[h] === lo && edgeHashHi[h] === hi) return false;
      h = (h + 1) & edgeHashMask;
    }
    if ((edgeHashCount + 1) * 2 >= edgeHashCap) {
      rehashEdges(edgeHashCap * 2, stamp);
      h = ((Math.imul(lo, 73856093) ^ Math.imul(hi, 19349663)) >>> 0) & edgeHashMask;
      while (edgeHashStamps[h] === stamp) h = (h + 1) & edgeHashMask;
    }
    edgeHashStamps[h] = stamp;
    edgeHashLo[h] = lo;
    edgeHashHi[h] = hi;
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

  const clothCoords: number = 3 * count;
  let gMinX: number = 0;
  let gMinY: number = 0;
  let gMinZ: number = 0;
  let gMaxX: number = 0;
  let gMaxY: number = 0;
  let gMaxZ: number = 0;
  let invX: number = 0;
  let invY: number = 0;
  let invZ: number = 0;

  function buildGrids(sweep: boolean): void {
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;

    const pBounds: Float64Array = pointGrid.bounds;
    for (let i: number = 0; i < freePointIds.length; ++i) {
      const at: number = 3 * freePointIds[i]!;
      let x0: number = positions[at]!;
      let x1: number = x0;
      let y0: number = positions[at + 1]!;
      let y1: number = y0;
      let z0: number = positions[at + 2]!;
      let z1: number = z0;
      if (sweep) {
        const ex: number = ends[at]!;
        const ey: number = ends[at + 1]!;
        const ez: number = ends[at + 2]!;
        if (ex < x0) x0 = ex;
        if (ex > x1) x1 = ex;
        if (ey < y0) y0 = ey;
        if (ey > y1) y1 = ey;
        if (ez < z0) z0 = ez;
        if (ez > z1) z1 = ez;
      }
      const b6: number = 6 * i;
      pBounds[b6] = x0 - outer;
      pBounds[b6 + 1] = y0 - outer;
      pBounds[b6 + 2] = z0 - outer;
      pBounds[b6 + 3] = x1 + outer;
      pBounds[b6 + 4] = y1 + outer;
      pBounds[b6 + 5] = z1 + outer;
    }

    const fBounds: Float64Array = faceGrid.bounds;
    for (let i: number = 0; i < freeFaces.length; ++i) {
      const f3: number = 3 * i;
      const a: number = 3 * freeFaceVerts[f3]!;
      const b: number = 3 * freeFaceVerts[f3 + 1]!;
      const c: number = 3 * freeFaceVerts[f3 + 2]!;
      let x0: number = positions[a]!;
      let x1: number = x0;
      let y0: number = positions[a + 1]!;
      let y1: number = y0;
      let z0: number = positions[a + 2]!;
      let z1: number = z0;
      const bx: number = positions[b]!;
      const by: number = positions[b + 1]!;
      const bz: number = positions[b + 2]!;
      if (bx < x0) x0 = bx;
      if (bx > x1) x1 = bx;
      if (by < y0) y0 = by;
      if (by > y1) y1 = by;
      if (bz < z0) z0 = bz;
      if (bz > z1) z1 = bz;
      const cx: number = positions[c]!;
      const cy: number = positions[c + 1]!;
      const cz: number = positions[c + 2]!;
      if (cx < x0) x0 = cx;
      if (cx > x1) x1 = cx;
      if (cy < y0) y0 = cy;
      if (cy > y1) y1 = cy;
      if (cz < z0) z0 = cz;
      if (cz > z1) z1 = cz;
      if (sweep) {
        const eax: number = ends[a]!;
        const eay: number = ends[a + 1]!;
        const eaz: number = ends[a + 2]!;
        if (eax < x0) x0 = eax;
        if (eax > x1) x1 = eax;
        if (eay < y0) y0 = eay;
        if (eay > y1) y1 = eay;
        if (eaz < z0) z0 = eaz;
        if (eaz > z1) z1 = eaz;
        const ebx: number = ends[b]!;
        const eby: number = ends[b + 1]!;
        const ebz: number = ends[b + 2]!;
        if (ebx < x0) x0 = ebx;
        if (ebx > x1) x1 = ebx;
        if (eby < y0) y0 = eby;
        if (eby > y1) y1 = eby;
        if (ebz < z0) z0 = ebz;
        if (ebz > z1) z1 = ebz;
        const ecx: number = ends[c]!;
        const ecy: number = ends[c + 1]!;
        const ecz: number = ends[c + 2]!;
        if (ecx < x0) x0 = ecx;
        if (ecx > x1) x1 = ecx;
        if (ecy < y0) y0 = ecy;
        if (ecy > y1) y1 = ecy;
        if (ecz < z0) z0 = ecz;
        if (ecz > z1) z1 = ecz;
      }
      x0 -= outer;
      y0 -= outer;
      z0 -= outer;
      x1 += outer;
      y1 += outer;
      z1 += outer;
      const b6: number = 6 * i;
      fBounds[b6] = x0;
      fBounds[b6 + 1] = y0;
      fBounds[b6 + 2] = z0;
      fBounds[b6 + 3] = x1;
      fBounds[b6 + 4] = y1;
      fBounds[b6 + 5] = z1;
      if (x0 < minX) minX = x0;
      if (y0 < minY) minY = y0;
      if (z0 < minZ) minZ = z0;
      if (x1 > maxX) maxX = x1;
      if (y1 > maxY) maxY = y1;
      if (z1 > maxZ) maxZ = z1;
    }

    const eBounds: Float64Array = edgeGrid.bounds;
    for (let i: number = 0; i < looseEdges.length; ++i) {
      const e2: number = 2 * i;
      const a: number = 3 * looseEdgeVerts[e2]!;
      const b: number = 3 * looseEdgeVerts[e2 + 1]!;
      let x0: number = positions[a]!;
      let x1: number = x0;
      let y0: number = positions[a + 1]!;
      let y1: number = y0;
      let z0: number = positions[a + 2]!;
      let z1: number = z0;
      const bx: number = positions[b]!;
      const by: number = positions[b + 1]!;
      const bz: number = positions[b + 2]!;
      if (bx < x0) x0 = bx;
      if (bx > x1) x1 = bx;
      if (by < y0) y0 = by;
      if (by > y1) y1 = by;
      if (bz < z0) z0 = bz;
      if (bz > z1) z1 = bz;
      if (sweep) {
        const eax: number = ends[a]!;
        const eay: number = ends[a + 1]!;
        const eaz: number = ends[a + 2]!;
        if (eax < x0) x0 = eax;
        if (eax > x1) x1 = eax;
        if (eay < y0) y0 = eay;
        if (eay > y1) y1 = eay;
        if (eaz < z0) z0 = eaz;
        if (eaz > z1) z1 = eaz;
        const ebx: number = ends[b]!;
        const eby: number = ends[b + 1]!;
        const ebz: number = ends[b + 2]!;
        if (ebx < x0) x0 = ebx;
        if (ebx > x1) x1 = ebx;
        if (eby < y0) y0 = eby;
        if (eby > y1) y1 = eby;
        if (ebz < z0) z0 = ebz;
        if (ebz > z1) z1 = ebz;
      }
      const b6: number = 6 * i;
      eBounds[b6] = x0 - outer;
      eBounds[b6 + 1] = y0 - outer;
      eBounds[b6 + 2] = z0 - outer;
      eBounds[b6 + 3] = x1 + outer;
      eBounds[b6 + 4] = y1 + outer;
      eBounds[b6 + 5] = z1 + outer;
    }

    gMinX = minX;
    gMinY = minY;
    gMinZ = minZ;
    gMaxX = maxX;
    gMaxY = maxY;
    gMaxZ = maxZ;
    invX = maxX > minX ? VOX_X / (maxX - minX) : 0;
    invY = maxY > minY ? VOX_Y / (maxY - minY) : 0;
    invZ = maxZ > minZ ? VOX_Z / (maxZ - minZ) : 0;

    voxelBits.fill(0);
    binClothGrid(faceGrid, gMinX, gMinY, gMinZ, invX, invY, invZ, voxelBits);
    binClothGrid(pointGrid, gMinX, gMinY, gMinZ, invX, invY, invZ, undefined);
    binClothGrid(edgeGrid, gMinX, gMinY, gMinZ, invX, invY, invZ, undefined);
  }

  return {
    visit: (sweep, accept, onChunk, initialLimit): void => {
      if (totalTris === 0 || freeFaces.length === 0) return;

      buildGrids(sweep);
      let activeLimit: number = initialLimit ?? 1;

      if (visitGen === 0xffffffff) {
        pointMark.fill(0);
        edgeHashStamps.fill(0);
        visitGen = 0;
      }
      const stamp: number = ++visitGen;
      edgeHashCount = 0;

      const pBounds: Float64Array = pointGrid.bounds;
      const pOff: Int32Array = pointGrid.cellOffsets;
      const pMark: Uint32Array = pointGrid.queryMark;
      const pOverflow: Int32Array = pointGrid.overflow;

      const fBounds: Float64Array = faceGrid.bounds;
      const fOff: Int32Array = faceGrid.cellOffsets;
      const fOverflow: Int32Array = faceGrid.overflow;

      const eBounds: Float64Array = edgeGrid.bounds;
      const eOff: Int32Array = edgeGrid.cellOffsets;
      const eMark: Uint32Array = edgeGrid.queryMark;
      const eOverflow: Int32Array = edgeGrid.overflow;

      for (let s: number = 0; s < numSupers; ++s) {
        const s6: number = 6 * s;
        const sx0: number = superBounds[s6]!;
        const sy0: number = superBounds[s6 + 1]!;
        const sz0: number = superBounds[s6 + 2]!;
        const sx1: number = superBounds[s6 + 3]!;
        const sy1: number = superBounds[s6 + 4]!;
        const sz1: number = superBounds[s6 + 5]!;
        if (
          sx1 < gMinX || sx0 > gMaxX ||
          sy1 < gMinY || sy0 > gMaxY ||
          sz1 < gMinZ || sz0 > gMaxZ
        ) {
          continue;
        }
        let sPCount: number = filterOverflow(pOverflow, pointGrid.overflowCount, pBounds, sx0, sy0, sz0, sx1, sy1, sz1, sPOver);
        let sFCount: number = filterOverflow(fOverflow, faceGrid.overflowCount, fBounds, sx0, sy0, sz0, sx1, sy1, sz1, sFOver);
        let sECount: number = filterOverflow(eOverflow, edgeGrid.overflowCount, eBounds, sx0, sy0, sz0, sx1, sy1, sz1, sEOver);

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

          const bPCount: number = filterOverflow(sPOver, sPCount, pBounds, bx0, by0, bz0, bx1, by1, bz1, bPOver);
          const bFCount: number = filterOverflow(sFOver, sFCount, fBounds, bx0, by0, bz0, bx1, by1, bz1, bFOver);
          const bECount: number = filterOverflow(sEOver, sECount, eBounds, bx0, by0, bz0, bx1, by1, bz1, bEOver);

          const pEntries: Int32Array = pointGrid.entries;
          const fEntries: Int32Array = faceGrid.entries;
          const eEntries: Int32Array = edgeGrid.entries;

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

            const tix0: number = clampVoxel(Math.floor((tMinX - gMinX) * invX), VOX_X);
            const tix1: number = clampVoxel(Math.floor((tMaxX - gMinX) * invX), VOX_X);
            const tiy0: number = clampVoxel(Math.floor((tMinY - gMinY) * invY), VOX_Y);
            const tiy1: number = clampVoxel(Math.floor((tMaxY - gMinY) * invY), VOX_Y);
            const tiz0: number = clampVoxel(Math.floor((tMinZ - gMinZ) * invZ), VOX_Z);
            const tiz1: number = clampVoxel(Math.floor((tMaxZ - gMinZ) * invZ), VOX_Z);

            if (tix0 === tix1 && tiy0 === tiy1 && tiz0 === tiz1) {
              // Single-cell triangle fast path: all 3 vertices and all 3 edges lie in `cell`.
              const cell: number = (tix0 * VOX_Y + tiy0) * VOX_Z + tiz0;
              if ((voxelBits[cell >>> 5]! & (1 << (cell & 31))) === 0) continue;

              const clearance: number = clearances[v0]!;

              // 1. Cloth freePoints vs skin triangle (v0, v1, v2)
              const pEnd: number = pOff[cell + 1]!;
              for (let k: number = pOff[cell]!; k < pEnd; ++k) {
                const slot: number = pEntries[k]!;
                const q6: number = 6 * slot;
                if (
                  tMinX <= pBounds[q6 + 3]! && pBounds[q6]! <= tMaxX &&
                  tMinY <= pBounds[q6 + 4]! && pBounds[q6 + 1]! <= tMaxY &&
                  tMinZ <= pBounds[q6 + 5]! && pBounds[q6 + 2]! <= tMaxZ
                ) {
                  accept(false, freePointIds[slot]!, v0, v1, v2, clearance, 0);
                }
              }
              for (let k: number = 0; k < bPCount; ++k) {
                const slot: number = bPOver[k]!;
                const q6: number = 6 * slot;
                if (
                  tMinX <= pBounds[q6 + 3]! && pBounds[q6]! <= tMaxX &&
                  tMinY <= pBounds[q6 + 4]! && pBounds[q6 + 1]! <= tMaxY &&
                  tMinZ <= pBounds[q6 + 5]! && pBounds[q6 + 2]! <= tMaxZ
                ) {
                  accept(false, freePointIds[slot]!, v0, v1, v2, clearance, 0);
                }
              }

              // 2. Cloth freeFaces vs skin vertices v0, v1, v2 (all in `cell`)
              const fStart: number = fOff[cell]!;
              const fEnd: number = fOff[cell + 1]!;
              if (fStart < fEnd || bFCount > 0) {
                for (let vi: number = 0; vi < 3; ++vi) {
                  const v: number = vi === 0 ? v0 : vi === 1 ? v1 : v2;
                  if (pointMark[v] === stamp) continue;
                  pointMark[v] = stamp;
                  const vx: number = vi === 0 ? x0 : vi === 1 ? x1 : x2;
                  const vy: number = vi === 0 ? y0 : vi === 1 ? y1 : y2;
                  const vz: number = vi === 0 ? z0 : vi === 1 ? z1 : z2;
                  const vcClear: number = clearances[v]!;
                  for (let k: number = fStart; k < fEnd; ++k) {
                    const slot: number = fEntries[k]!;
                    const q6: number = 6 * slot;
                    if (
                      vx <= fBounds[q6 + 3]! && fBounds[q6]! <= vx &&
                      vy <= fBounds[q6 + 4]! && fBounds[q6 + 1]! <= vy &&
                      vz <= fBounds[q6 + 5]! && fBounds[q6 + 2]! <= vz
                    ) {
                      const f3: number = 3 * slot;
                      accept(
                        false,
                        v,
                        freeFaceVerts[f3]!,
                        freeFaceVerts[f3 + 1]!,
                        freeFaceVerts[f3 + 2]!,
                        vcClear,
                        0,
                      );
                    }
                  }
                  for (let k: number = 0; k < bFCount; ++k) {
                    const slot: number = bFOver[k]!;
                    const q6: number = 6 * slot;
                    if (
                      vx <= fBounds[q6 + 3]! && fBounds[q6]! <= vx &&
                      vy <= fBounds[q6 + 4]! && fBounds[q6 + 1]! <= vy &&
                      vz <= fBounds[q6 + 5]! && fBounds[q6 + 2]! <= vz
                    ) {
                      const f3: number = 3 * slot;
                      accept(
                        false,
                        v,
                        freeFaceVerts[f3]!,
                        freeFaceVerts[f3 + 1]!,
                        freeFaceVerts[f3 + 2]!,
                        vcClear,
                        0,
                      );
                    }
                  }
                }
              }

              // 3. Cloth looseEdges vs skin edges (all in `cell`)
              const eStart: number = eOff[cell]!;
              const eEnd: number = eOff[cell + 1]!;
              if (eStart < eEnd || bECount > 0) {
                for (let ei: number = 0; ei < 3; ++ei) {
                  const ea: number = ei === 0 ? v0 : ei === 1 ? v1 : v2;
                  const eb: number = ei === 0 ? v1 : ei === 1 ? v2 : v0;
                  const lo: number = ea < eb ? ea : eb;
                  const hi: number = ea < eb ? eb : ea;
                  if (!admitEdge(lo, hi, stamp)) continue;
                  const ax: number = ei === 0 ? x0 : ei === 1 ? x1 : x2;
                  const ay: number = ei === 0 ? y0 : ei === 1 ? y1 : y2;
                  const az: number = ei === 0 ? z0 : ei === 1 ? z1 : z2;
                  const bx: number = ei === 0 ? x1 : ei === 1 ? x2 : x0;
                  const by: number = ei === 0 ? y1 : ei === 1 ? y2 : y0;
                  const bz: number = ei === 0 ? z1 : ei === 1 ? z2 : z0;
                  const ex0: number = ax < bx ? ax : bx;
                  const ex1: number = ax > bx ? ax : bx;
                  const ey0: number = ay < by ? ay : by;
                  const ey1: number = ay > by ? ay : by;
                  const ez0: number = az < bz ? az : bz;
                  const ez1: number = az > bz ? az : bz;
                  const dx: number = ax - bx;
                  const dy: number = ay - by;
                  const dz: number = az - bz;
                  const skinLenSq: number = dx * dx + dy * dy + dz * dz;
                  const ecClear: number = clearances[lo]!;
                  for (let k: number = eStart; k < eEnd; ++k) {
                    const slot: number = eEntries[k]!;
                    const q6: number = 6 * slot;
                    if (
                      ex0 <= eBounds[q6 + 3]! && eBounds[q6]! <= ex1 &&
                      ey0 <= eBounds[q6 + 4]! && eBounds[q6 + 1]! <= ey1 &&
                      ez0 <= eBounds[q6 + 5]! && eBounds[q6 + 2]! <= ez1
                    ) {
                      const e2: number = 2 * slot;
                      accept(
                        true,
                        looseEdgeVerts[e2]!,
                        looseEdgeVerts[e2 + 1]!,
                        lo,
                        hi,
                        ecClear,
                        looseEdgeScaleArr[slot]! * skinLenSq,
                      );
                    }
                  }
                  for (let k: number = 0; k < bECount; ++k) {
                    const slot: number = bEOver[k]!;
                    const q6: number = 6 * slot;
                    if (
                      ex0 <= eBounds[q6 + 3]! && eBounds[q6]! <= ex1 &&
                      ey0 <= eBounds[q6 + 4]! && eBounds[q6 + 1]! <= ey1 &&
                      ez0 <= eBounds[q6 + 5]! && eBounds[q6 + 2]! <= ez1
                    ) {
                      const e2: number = 2 * slot;
                      accept(
                        true,
                        looseEdgeVerts[e2]!,
                        looseEdgeVerts[e2 + 1]!,
                        lo,
                        hi,
                        ecClear,
                        looseEdgeScaleArr[slot]! * skinLenSq,
                      );
                    }
                  }
                }
              }
              continue;
            }

            if (!hasMarkedVoxel(tix0, tix1, tiy0, tiy1, tiz0, tiz1)) continue;

            const clearance: number = clearances[v0]!;

            // 1. Cloth freePoints vs multi-cell skin triangle
            if (pointGrid.queryGen === 0xffffffff) {
              pMark.fill(0);
              pointGrid.queryGen = 0;
            }
            const pqStamp: number = ++pointGrid.queryGen;
            for (let ix: number = tix0; ix <= tix1; ++ix) {
              const xOff: number = ix * VOX_Y * VOX_Z;
              for (let iy: number = tiy0; iy <= tiy1; ++iy) {
                const xyOff: number = xOff + iy * VOX_Z;
                for (let iz: number = tiz0; iz <= tiz1; ++iz) {
                  const cell: number = xyOff + iz;
                  const end: number = pOff[cell + 1]!;
                  for (let k: number = pOff[cell]!; k < end; ++k) {
                    const slot: number = pEntries[k]!;
                    if (pMark[slot] === pqStamp) continue;
                    pMark[slot] = pqStamp;
                    const q6: number = 6 * slot;
                    if (
                      tMinX <= pBounds[q6 + 3]! && pBounds[q6]! <= tMaxX &&
                      tMinY <= pBounds[q6 + 4]! && pBounds[q6 + 1]! <= tMaxY &&
                      tMinZ <= pBounds[q6 + 5]! && pBounds[q6 + 2]! <= tMaxZ
                    ) {
                      accept(false, freePointIds[slot]!, v0, v1, v2, clearance, 0);
                    }
                  }
                }
              }
            }
            for (let k: number = 0; k < bPCount; ++k) {
              const slot: number = bPOver[k]!;
              const q6: number = 6 * slot;
              if (
                tMinX <= pBounds[q6 + 3]! && pBounds[q6]! <= tMaxX &&
                tMinY <= pBounds[q6 + 4]! && pBounds[q6 + 1]! <= tMaxY &&
                tMinZ <= pBounds[q6 + 5]! && pBounds[q6 + 2]! <= tMaxZ
              ) {
                accept(false, freePointIds[slot]!, v0, v1, v2, clearance, 0);
              }
            }

            // 2. Cloth freeFaces vs skin vertices v0, v1, v2
            for (let vi: number = 0; vi < 3; ++vi) {
              const v: number = vi === 0 ? v0 : vi === 1 ? v1 : v2;
              if (pointMark[v] === stamp) continue;
              pointMark[v] = stamp;
              const vx: number = vi === 0 ? x0 : vi === 1 ? x1 : x2;
              const vy: number = vi === 0 ? y0 : vi === 1 ? y1 : y2;
              const vz: number = vi === 0 ? z0 : vi === 1 ? z1 : z2;
              if (vx < gMinX || vx > gMaxX || vy < gMinY || vy > gMaxY || vz < gMinZ || vz > gMaxZ) {
                continue;
              }
              const vc: number =
                (clampVoxel(Math.floor((vx - gMinX) * invX), VOX_X) * VOX_Y +
                  clampVoxel(Math.floor((vy - gMinY) * invY), VOX_Y)) * VOX_Z +
                clampVoxel(Math.floor((vz - gMinZ) * invZ), VOX_Z);
              const fEnd: number = fOff[vc + 1]!;
              const vcClear: number = clearances[v]!;
              for (let k: number = fOff[vc]!; k < fEnd; ++k) {
                const slot: number = fEntries[k]!;
                const q6: number = 6 * slot;
                if (
                  vx <= fBounds[q6 + 3]! && fBounds[q6]! <= vx &&
                  vy <= fBounds[q6 + 4]! && fBounds[q6 + 1]! <= vy &&
                  vz <= fBounds[q6 + 5]! && fBounds[q6 + 2]! <= vz
                ) {
                  const f3: number = 3 * slot;
                  accept(
                    false,
                    v,
                    freeFaceVerts[f3]!,
                    freeFaceVerts[f3 + 1]!,
                    freeFaceVerts[f3 + 2]!,
                    vcClear,
                    0,
                  );
                }
              }
              for (let k: number = 0; k < bFCount; ++k) {
                const slot: number = bFOver[k]!;
                const q6: number = 6 * slot;
                if (
                  vx <= fBounds[q6 + 3]! && fBounds[q6]! <= vx &&
                  vy <= fBounds[q6 + 4]! && fBounds[q6 + 1]! <= vy &&
                  vz <= fBounds[q6 + 5]! && fBounds[q6 + 2]! <= vz
                ) {
                  const f3: number = 3 * slot;
                  accept(
                    false,
                    v,
                    freeFaceVerts[f3]!,
                    freeFaceVerts[f3 + 1]!,
                    freeFaceVerts[f3 + 2]!,
                    vcClear,
                    0,
                  );
                }
              }
            }

            // 3. Cloth looseEdges vs multi-cell skin edges
            for (let ei: number = 0; ei < 3; ++ei) {
              const ea: number = ei === 0 ? v0 : ei === 1 ? v1 : v2;
              const eb: number = ei === 0 ? v1 : ei === 1 ? v2 : v0;
              const ax: number = ei === 0 ? x0 : ei === 1 ? x1 : x2;
              const ay: number = ei === 0 ? y0 : ei === 1 ? y1 : y2;
              const az: number = ei === 0 ? z0 : ei === 1 ? z1 : z2;
              const bx: number = ei === 0 ? x1 : ei === 1 ? x2 : x0;
              const by: number = ei === 0 ? y1 : ei === 1 ? y2 : y0;
              const bz: number = ei === 0 ? z1 : ei === 1 ? z2 : z0;
              const ex0: number = ax < bx ? ax : bx;
              const ex1: number = ax > bx ? ax : bx;
              if (ex1 < gMinX || ex0 > gMaxX) continue;
              const ey0: number = ay < by ? ay : by;
              const ey1: number = ay > by ? ay : by;
              if (ey1 < gMinY || ey0 > gMaxY) continue;
              const ez0: number = az < bz ? az : bz;
              const ez1: number = az > bz ? az : bz;
              if (ez1 < gMinZ || ez0 > gMaxZ) continue;

              const eix0: number = clampVoxel(Math.floor((ex0 - gMinX) * invX), VOX_X);
              const eix1: number = clampVoxel(Math.floor((ex1 - gMinX) * invX), VOX_X);
              const eiy0: number = clampVoxel(Math.floor((ey0 - gMinY) * invY), VOX_Y);
              const eiy1: number = clampVoxel(Math.floor((ey1 - gMinY) * invY), VOX_Y);
              const eiz0: number = clampVoxel(Math.floor((ez0 - gMinZ) * invZ), VOX_Z);
              const eiz1: number = clampVoxel(Math.floor((ez1 - gMinZ) * invZ), VOX_Z);

              const singleCell: boolean = eix0 === eix1 && eiy0 === eiy1 && eiz0 === eiz1;
              if (singleCell && bECount === 0) {
                const cell: number = (eix0 * VOX_Y + eiy0) * VOX_Z + eiz0;
                if (eOff[cell] === eOff[cell + 1]) continue;
              }

              const lo: number = ea < eb ? ea : eb;
              const hi: number = ea < eb ? eb : ea;
              if (!admitEdge(lo, hi, stamp)) continue;

              const dx: number = ax - bx;
              const dy: number = ay - by;
              const dz: number = az - bz;
              const skinLenSq: number = dx * dx + dy * dy + dz * dz;
              const ecClear: number = clearances[lo]!;

              if (singleCell) {
                const cell: number = (eix0 * VOX_Y + eiy0) * VOX_Z + eiz0;
                const end: number = eOff[cell + 1]!;
                for (let k: number = eOff[cell]!; k < end; ++k) {
                  const slot: number = eEntries[k]!;
                  const q6: number = 6 * slot;
                  if (
                    ex0 <= eBounds[q6 + 3]! && eBounds[q6]! <= ex1 &&
                    ey0 <= eBounds[q6 + 4]! && eBounds[q6 + 1]! <= ey1 &&
                    ez0 <= eBounds[q6 + 5]! && eBounds[q6 + 2]! <= ez1
                  ) {
                    const e2: number = 2 * slot;
                    accept(
                      true,
                      looseEdgeVerts[e2]!,
                      looseEdgeVerts[e2 + 1]!,
                      lo,
                      hi,
                      ecClear,
                      looseEdgeScaleArr[slot]! * skinLenSq,
                    );
                  }
                }
              } else {
                if (edgeGrid.queryGen === 0xffffffff) {
                  eMark.fill(0);
                  edgeGrid.queryGen = 0;
                }
                const qStamp: number = ++edgeGrid.queryGen;
                for (let ix: number = eix0; ix <= eix1; ++ix) {
                  const xOff: number = ix * VOX_Y * VOX_Z;
                  for (let iy: number = eiy0; iy <= eiy1; ++iy) {
                    const xyOff: number = xOff + iy * VOX_Z;
                    for (let iz: number = eiz0; iz <= eiz1; ++iz) {
                      const cell: number = xyOff + iz;
                      const end: number = eOff[cell + 1]!;
                      for (let k: number = eOff[cell]!; k < end; ++k) {
                        const slot: number = eEntries[k]!;
                        if (eMark[slot] === qStamp) continue;
                        eMark[slot] = qStamp;
                        const q6: number = 6 * slot;
                        if (
                          ex0 <= eBounds[q6 + 3]! && eBounds[q6]! <= ex1 &&
                          ey0 <= eBounds[q6 + 4]! && eBounds[q6 + 1]! <= ey1 &&
                          ez0 <= eBounds[q6 + 5]! && eBounds[q6 + 2]! <= ez1
                        ) {
                          const e2: number = 2 * slot;
                          accept(
                            true,
                            looseEdgeVerts[e2]!,
                            looseEdgeVerts[e2 + 1]!,
                            lo,
                            hi,
                            ecClear,
                            looseEdgeScaleArr[slot]! * skinLenSq,
                          );
                        }
                      }
                    }
                  }
                }
              }
              for (let k: number = 0; k < bECount; ++k) {
                const slot: number = bEOver[k]!;
                const q6: number = 6 * slot;
                if (
                  ex0 <= eBounds[q6 + 3]! && eBounds[q6]! <= ex1 &&
                  ey0 <= eBounds[q6 + 4]! && eBounds[q6 + 1]! <= ey1 &&
                  ez0 <= eBounds[q6 + 5]! && eBounds[q6 + 2]! <= ez1
                ) {
                  const e2: number = 2 * slot;
                  accept(
                    true,
                    looseEdgeVerts[e2]!,
                    looseEdgeVerts[e2 + 1]!,
                    lo,
                    hi,
                    ecClear,
                    looseEdgeScaleArr[slot]! * skinLenSq,
                  );
                }
              }
            }
          }

          if (onChunk !== undefined) {
            const nextLimit: number = onChunk();
            if (nextLimit <= 0) return;
            if (sweep && nextLimit < 0.5 * activeLimit) {
              activeLimit = nextLimit;
              for (let i: number = 0; i < clothCoords; ++i) {
                ends[i] = positions[i]! + activeLimit * steps[i]!;
              }
              buildGrids(true);
              if (
                sx1 < gMinX || sx0 > gMaxX ||
                sy1 < gMinY || sy0 > gMaxY ||
                sz1 < gMinZ || sz0 > gMaxZ
              ) {
                break;
              }
              sPCount = filterOverflow(pOverflow, pointGrid.overflowCount, pBounds, sx0, sy0, sz0, sx1, sy1, sz1, sPOver);
              sFCount = filterOverflow(fOverflow, faceGrid.overflowCount, fBounds, sx0, sy0, sz0, sx1, sy1, sz1, sFOver);
              sECount = filterOverflow(eOverflow, edgeGrid.overflowCount, eBounds, sx0, sy0, sz0, sx1, sy1, sz1, sEOver);
            }
          }
        }
      }
    },
  };
}

function createClothGrid(count: number): IClothGrid {
  return {
    count,
    bounds: new Float64Array(6 * count),
    cellBoxes: new Uint8Array(6 * count),
    cellCounts: new Int32Array(NUM_CELLS),
    cellOffsets: new Int32Array(NUM_CELLS + 1),
    cellWrite: new Int32Array(NUM_CELLS),
    entries: new Int32Array(Math.max(16, count * 8)),
    overflow: new Int32Array(count),
    overflowCount: 0,
    queryMark: new Uint32Array(count),
    queryGen: 0,
  };
}

function filterOverflow(
  src: Int32Array,
  srcCount: number,
  bounds: Float64Array,
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  dst: Int32Array,
): number {
  let out: number = 0;
  for (let k: number = 0; k < srcCount; ++k) {
    const slot: number = src[k]!;
    const q6: number = 6 * slot;
    if (
      x0 <= bounds[q6 + 3]! && bounds[q6]! <= x1 &&
      y0 <= bounds[q6 + 4]! && bounds[q6 + 1]! <= y1 &&
      z0 <= bounds[q6 + 5]! && bounds[q6 + 2]! <= z1
    ) {
      dst[out++] = slot;
    }
  }
  return out;
}

function binClothGrid(
  grid: IClothGrid,
  gMinX: number,
  gMinY: number,
  gMinZ: number,
  invX: number,
  invY: number,
  invZ: number,
  voxelBits: Uint32Array | undefined,
): void {
  const { count, bounds, cellBoxes, cellCounts, cellOffsets, cellWrite, overflow } = grid;
  cellCounts.fill(0);
  let overCount: number = 0;
  let totalEntries: number = 0;

  for (let i: number = 0; i < count; ++i) {
    const b6: number = 6 * i;
    const ix0: number = clampVoxel(Math.floor((bounds[b6]! - gMinX) * invX), VOX_X);
    const ix1: number = clampVoxel(Math.floor((bounds[b6 + 3]! - gMinX) * invX), VOX_X);
    const iy0: number = clampVoxel(Math.floor((bounds[b6 + 1]! - gMinY) * invY), VOX_Y);
    const iy1: number = clampVoxel(Math.floor((bounds[b6 + 4]! - gMinY) * invY), VOX_Y);
    const iz0: number = clampVoxel(Math.floor((bounds[b6 + 2]! - gMinZ) * invZ), VOX_Z);
    const iz1: number = clampVoxel(Math.floor((bounds[b6 + 5]! - gMinZ) * invZ), VOX_Z);
    cellBoxes[b6] = ix0;
    cellBoxes[b6 + 1] = ix1;
    cellBoxes[b6 + 2] = iy0;
    cellBoxes[b6 + 3] = iy1;
    cellBoxes[b6 + 4] = iz0;
    cellBoxes[b6 + 5] = iz1;
    if (voxelBits !== undefined) {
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
    const span: number = (ix1 - ix0 + 1) * (iy1 - iy0 + 1) * (iz1 - iz0 + 1);
    if (span > MAX_FEATURE_CELLS) {
      overflow[overCount++] = i;
      cellBoxes[b6] = 255;
      continue;
    }
    totalEntries += span;
    for (let ix: number = ix0; ix <= ix1; ++ix) {
      const xOff: number = ix * VOX_Y * VOX_Z;
      for (let iy: number = iy0; iy <= iy1; ++iy) {
        const xyOff: number = xOff + iy * VOX_Z;
        for (let iz: number = iz0; iz <= iz1; ++iz) {
          ++cellCounts[xyOff + iz]!;
        }
      }
    }
  }

  grid.overflowCount = overCount;
  let running: number = 0;
  for (let c: number = 0; c < NUM_CELLS; ++c) {
    cellOffsets[c] = running;
    cellWrite[c] = running;
    running += cellCounts[c]!;
  }
  cellOffsets[NUM_CELLS] = running;
  if (totalEntries > grid.entries.length) {
    let nextCap: number = grid.entries.length;
    while (nextCap < totalEntries) nextCap *= 2;
    grid.entries = new Int32Array(nextCap);
  }
  const entries: Int32Array = grid.entries;
  for (let i: number = 0; i < count; ++i) {
    const b6: number = 6 * i;
    const ix0: number = cellBoxes[b6]!;
    if (ix0 === 255) continue;
    const ix1: number = cellBoxes[b6 + 1]!;
    const iy0: number = cellBoxes[b6 + 2]!;
    const iy1: number = cellBoxes[b6 + 3]!;
    const iz0: number = cellBoxes[b6 + 4]!;
    const iz1: number = cellBoxes[b6 + 5]!;
    for (let ix: number = ix0; ix <= ix1; ++ix) {
      const xOff: number = ix * VOX_Y * VOX_Z;
      for (let iy: number = iy0; iy <= iy1; ++iy) {
        const xyOff: number = xOff + iy * VOX_Z;
        for (let iz: number = iz0; iz <= iz1; ++iz) {
          const cell: number = xyOff + iz;
          entries[cellWrite[cell]!++] = i;
        }
      }
    }
  }
}

function clampVoxel(index: number, limit: number): number {
  return index < 0 ? 0 : index >= limit ? limit - 1 : index;
}
