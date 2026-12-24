import type { IndexedClothFeature } from "../soft-body-contact/IndexedClothFeature";
import type { GarmentPairVisitor } from "./GarmentPairVisitor";
import type { IGarmentObstacle } from "./IGarmentObstacle";

/**
 * ROI-pruned Morton-sorted static BVH traversal for high-resolution stationary
 * wearer skins.
 *
 * Pre-extracts and deduplicates skin vertices and skin edges once within the
 * garment's padded region of interest (with an exact O(1) boundary guard that
 * expands to the full mesh if any cloth vertex ever nears the ROI wall), sorts
 * primitives by 30-bit Morton codes via linear radix sort, and builds flat
 * binary BVHs (leaf size <= 8) with precomputed primitive AABBs. Each `visit`
 * queries only the small cloth feature sets (`freePoints`, `freeFaces`,
 * `looseEdges`) using a fixed stack and live `onChunk` limit shrinking.
 *
 * A moving face or edge also leaves out what stays beyond the outer distance along
 * its starting normal for the whole way, the separating axis of libuipc 60ff5bae
 * (Apache-2.0), `src/backends/cuda/utils/distance/swept_lower_bound.h`,
 * `projected_gap`: every point of a moving feature lies between the least and the
 * greatest projection of its moving vertices.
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
    accept: GarmentPairVisitor,
    onChunk?: () => number,
    initialLimit?: number,
    /** Metres added to the outer distance of this visit. */
    margin?: number,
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
    clearances,
  } = props;

  let totalTris: number = 0;
  for (let i: number = 0; i < obstacles.length; ++i) {
    totalTris += Math.floor(obstacles[i]!.indices.length / 3);
  }
  const allTriVerts: Uint32Array = new Uint32Array(3 * totalTris);
  let vOffset: number = count;
  let tWrite: number = 0;
  for (let oi: number = 0; oi < obstacles.length; ++oi) {
    const obs: IGarmentObstacle = obstacles[oi]!;
    const idx = obs.indices;
    for (let i: number = 0; i + 2 < idx.length; i += 3) {
      allTriVerts[tWrite] = vOffset + idx[i]!;
      allTriVerts[tWrite + 1] = vOffset + idx[i + 1]!;
      allTriVerts[tWrite + 2] = vOffset + idx[i + 2]!;
      tWrite += 3;
    }
    vOffset += Math.floor(obs.positions.length / 3);
  }

  const freePointIds: Int32Array = new Int32Array(freePoints.length);
  for (let i: number = 0; i < freePoints.length; ++i)
    freePointIds[i] = freePoints[i]![0]!;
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

  const stack: Int32Array = new Int32Array(64);
  let roi: IRoiIndex | undefined;

  function buildRoi(
    full: boolean,
    rMinX: number,
    rMinY: number,
    rMinZ: number,
    rMaxX: number,
    rMaxY: number,
    rMaxZ: number,
  ): IRoiIndex {
    // 1. Collect ROI triangles.
    const rawTriIdx: Int32Array = new Int32Array(totalTris);
    let triCount: number = 0;
    if (full) {
      for (let t: number = 0; t < totalTris; ++t) rawTriIdx[triCount++] = t;
    } else {
      for (let t: number = 0; t < totalTris; ++t) {
        const t3: number = 3 * t;
        const p0: number = 3 * allTriVerts[t3]!;
        const p1: number = 3 * allTriVerts[t3 + 1]!;
        const p2: number = 3 * allTriVerts[t3 + 2]!;
        const x0: number = positions[p0]!;
        const x1: number = positions[p1]!;
        const x2: number = positions[p2]!;
        const tMinX: number = x0 < x1 ? (x0 < x2 ? x0 : x2) : x1 < x2 ? x1 : x2;
        const tMaxX: number = x0 > x1 ? (x0 > x2 ? x0 : x2) : x1 > x2 ? x1 : x2;
        if (tMaxX < rMinX || tMinX > rMaxX) continue;
        const y0: number = positions[p0 + 1]!;
        const y1: number = positions[p1 + 1]!;
        const y2: number = positions[p2 + 1]!;
        const tMinY: number = y0 < y1 ? (y0 < y2 ? y0 : y2) : y1 < y2 ? y1 : y2;
        const tMaxY: number = y0 > y1 ? (y0 > y2 ? y0 : y2) : y1 > y2 ? y1 : y2;
        if (tMaxY < rMinY || tMinY > rMaxY) continue;
        const z0: number = positions[p0 + 2]!;
        const z1: number = positions[p1 + 2]!;
        const z2: number = positions[p2 + 2]!;
        const tMinZ: number = z0 < z1 ? (z0 < z2 ? z0 : z2) : z1 < z2 ? z1 : z2;
        const tMaxZ: number = z0 > z1 ? (z0 > z2 ? z0 : z2) : z1 > z2 ? z1 : z2;
        if (tMaxZ < rMinZ || tMinZ > rMaxZ) continue;
        rawTriIdx[triCount++] = t;
      }
    }

    // 2. Deduplicate unique vertices and unique edges inside the ROI once.
    const vertSeen: Uint8Array = new Uint8Array(totalVerts);
    const rawVerts: Int32Array = new Int32Array(
      Math.min(totalVerts, 3 * triCount),
    );
    let vertCount: number = 0;

    let edgeHashCap: number = 1024;
    const minEdgeCap: number = Math.max(1024, triCount * 4);
    while (edgeHashCap < minEdgeCap) edgeHashCap *= 2;
    const edgeHashMask: number = edgeHashCap - 1;
    const edgeHashLo: Int32Array = new Int32Array(edgeHashCap);
    const edgeHashHi: Int32Array = new Int32Array(edgeHashCap);
    const edgeHashUsed: Uint8Array = new Uint8Array(edgeHashCap);
    const rawEdgeA: Int32Array = new Int32Array(3 * triCount);
    const rawEdgeB: Int32Array = new Int32Array(3 * triCount);
    let edgeCount: number = 0;

    let mMinX: number = Infinity;
    let mMinY: number = Infinity;
    let mMinZ: number = Infinity;
    let mMaxX: number = -Infinity;
    let mMaxY: number = -Infinity;
    let mMaxZ: number = -Infinity;

    for (let i: number = 0; i < triCount; ++i) {
      const t3: number = 3 * rawTriIdx[i]!;
      const v0: number = allTriVerts[t3]!;
      const v1: number = allTriVerts[t3 + 1]!;
      const v2: number = allTriVerts[t3 + 2]!;
      if (vertSeen[v0] === 0) {
        vertSeen[v0] = 1;
        rawVerts[vertCount++] = v0;
        const p: number = 3 * v0;
        const x: number = positions[p]!;
        const y: number = positions[p + 1]!;
        const z: number = positions[p + 2]!;
        if (x < mMinX) mMinX = x;
        if (x > mMaxX) mMaxX = x;
        if (y < mMinY) mMinY = y;
        if (y > mMaxY) mMaxY = y;
        if (z < mMinZ) mMinZ = z;
        if (z > mMaxZ) mMaxZ = z;
      }
      if (vertSeen[v1] === 0) {
        vertSeen[v1] = 1;
        rawVerts[vertCount++] = v1;
        const p: number = 3 * v1;
        const x: number = positions[p]!;
        const y: number = positions[p + 1]!;
        const z: number = positions[p + 2]!;
        if (x < mMinX) mMinX = x;
        if (x > mMaxX) mMaxX = x;
        if (y < mMinY) mMinY = y;
        if (y > mMaxY) mMaxY = y;
        if (z < mMinZ) mMinZ = z;
        if (z > mMaxZ) mMaxZ = z;
      }
      if (vertSeen[v2] === 0) {
        vertSeen[v2] = 1;
        rawVerts[vertCount++] = v2;
        const p: number = 3 * v2;
        const x: number = positions[p]!;
        const y: number = positions[p + 1]!;
        const z: number = positions[p + 2]!;
        if (x < mMinX) mMinX = x;
        if (x > mMaxX) mMaxX = x;
        if (y < mMinY) mMinY = y;
        if (y > mMaxY) mMaxY = y;
        if (z < mMinZ) mMinZ = z;
        if (z > mMaxZ) mMaxZ = z;
      }
      for (let ei: number = 0; ei < 3; ++ei) {
        const ea: number = ei === 0 ? v0 : ei === 1 ? v1 : v2;
        const eb: number = ei === 0 ? v1 : ei === 1 ? v2 : v0;
        const lo: number = ea < eb ? ea : eb;
        const hi: number = ea < eb ? eb : ea;
        let h: number = ((Math.imul(lo, 73856093) ^
          Math.imul(hi, 19349663)) >>>
          0) &
          edgeHashMask;
        let exists: boolean = false;
        while (edgeHashUsed[h] === 1) {
          if (edgeHashLo[h] === lo && edgeHashHi[h] === hi) {
            exists = true;
            break;
          }
          h = (h + 1) & edgeHashMask;
        }
        if (!exists) {
          edgeHashUsed[h] = 1;
          edgeHashLo[h] = lo;
          edgeHashHi[h] = hi;
          rawEdgeA[edgeCount] = lo;
          rawEdgeB[edgeCount] = hi;
          ++edgeCount;
        }
      }
    }

    const invX: number = mMaxX > mMinX ? 1023 / (mMaxX - mMinX) : 0;
    const invY: number = mMaxY > mMinY ? 1023 / (mMaxY - mMinY) : 0;
    const invZ: number = mMaxZ > mMinZ ? 1023 / (mMaxZ - mMinZ) : 0;

    // 3. Morton-sort and build static Triangle BVH.
    const triCodes: Uint32Array = new Uint32Array(triCount);
    const triOrder: Int32Array = new Int32Array(triCount);
    for (let i: number = 0; i < triCount; ++i) {
      const t3: number = 3 * rawTriIdx[i]!;
      const p0: number = 3 * allTriVerts[t3]!;
      const p1: number = 3 * allTriVerts[t3 + 1]!;
      const p2: number = 3 * allTriVerts[t3 + 2]!;
      const cx: number = (positions[p0]! + positions[p1]! + positions[p2]!) / 3;
      const cy: number = (positions[p0 +
        1]! +
        positions[p1 +
        1]! +
        positions[p2 +
        1]!) /
        3;
      const cz: number = (positions[p0 +
        2]! +
        positions[p1 +
        2]! +
        positions[p2 +
        2]!) /
        3;
      triCodes[i] = morton30(
        (cx - mMinX) * invX,
        (cy - mMinY) * invY,
        (cz - mMinZ) * invZ,
      );
      triOrder[i] = i;
    }
    radixSortByCode(triCodes, triOrder, triCount);
    const triVerts: Uint32Array = new Uint32Array(3 * triCount);
    const triBounds: Float64Array = new Float64Array(6 * triCount);
    const triNorm: Float64Array = new Float64Array(4 * triCount);
    const triClear: Float64Array = new Float64Array(triCount);
    for (let i: number = 0; i < triCount; ++i) {
      const srcT3: number = 3 * rawTriIdx[triOrder[i]!]!;
      const v0: number = allTriVerts[srcT3]!;
      const v1: number = allTriVerts[srcT3 + 1]!;
      const v2: number = allTriVerts[srcT3 + 2]!;
      const dst3: number = 3 * i;
      triVerts[dst3] = v0;
      triVerts[dst3 + 1] = v1;
      triVerts[dst3 + 2] = v2;
      triClear[i] = clearances[v0]!;
      const p0: number = 3 * v0;
      const p1: number = 3 * v1;
      const p2: number = 3 * v2;
      const x0: number = positions[p0]!;
      const x1: number = positions[p1]!;
      const x2: number = positions[p2]!;
      const y0: number = positions[p0 + 1]!;
      const y1: number = positions[p1 + 1]!;
      const y2: number = positions[p2 + 1]!;
      const z0: number = positions[p0 + 2]!;
      const z1: number = positions[p1 + 2]!;
      const z2: number = positions[p2 + 2]!;
      const b6: number = 6 * i;
      triBounds[b6] = x0 < x1 ? (x0 < x2 ? x0 : x2) : (x1 < x2 ? x1 : x2);
      triBounds[b6 + 1] = y0 < y1 ? (y0 < y2 ? y0 : y2) : (y1 < y2 ? y1 : y2);
      triBounds[b6 + 2] = z0 < z1 ? (z0 < z2 ? z0 : z2) : (z1 < z2 ? z1 : z2);
      triBounds[b6 + 3] = x0 > x1 ? (x0 > x2 ? x0 : x2) : (x1 > x2 ? x1 : x2);
      triBounds[b6 + 4] = y0 > y1 ? (y0 > y2 ? y0 : y2) : (y1 > y2 ? y1 : y2);
      triBounds[b6 + 5] = z0 > z1 ? (z0 > z2 ? z0 : z2) : (z1 > z2 ? z1 : z2);
      const e1x: number = x1 - x0;
      const e1y: number = y1 - y0;
      const e1z: number = z1 - z0;
      const e2x: number = x2 - x0;
      const e2y: number = y2 - y0;
      const e2z: number = z2 - z0;
      const nx: number = e1y * e2z - e1z * e2y;
      const ny: number = e1z * e2x - e1x * e2z;
      const nz: number = e1x * e2y - e1y * e2x;
      const nLen: number = Math.hypot(nx, ny, nz);
      if (nLen > 1e-15) {
        const invN: number = 1 / nLen;
        const ux: number = nx * invN;
        const uy: number = ny * invN;
        const uz: number = nz * invN;
        const n4: number = 4 * i;
        triNorm[n4] = ux;
        triNorm[n4 + 1] = uy;
        triNorm[n4 + 2] = uz;
        triNorm[n4 + 3] = ux * x0 + uy * y0 + uz * z0;
      }
    }
    const faceBvh: IBvh = buildBvhFromBounds(triBounds, triCount);

    // 4. Morton-sort and build static Vertex BVH.
    const vertCodes: Uint32Array = new Uint32Array(vertCount);
    const vertOrder: Int32Array = new Int32Array(vertCount);
    for (let i: number = 0; i < vertCount; ++i) {
      const p: number = 3 * rawVerts[i]!;
      vertCodes[i] = morton30(
        (positions[p]! - mMinX) * invX,
        (positions[p + 1]! - mMinY) * invY,
        (positions[p + 2]! - mMinZ) * invZ,
      );
      vertOrder[i] = i;
    }
    radixSortByCode(vertCodes, vertOrder, vertCount);
    const vertIds: Int32Array = new Int32Array(vertCount);
    const vertCoords: Float64Array = new Float64Array(3 * vertCount);
    const vertClear: Float64Array = new Float64Array(vertCount);
    for (let i: number = 0; i < vertCount; ++i) {
      const v: number = rawVerts[vertOrder[i]!]!;
      vertIds[i] = v;
      vertClear[i] = clearances[v]!;
      const p: number = 3 * v;
      const d3: number = 3 * i;
      vertCoords[d3] = positions[p]!;
      vertCoords[d3 + 1] = positions[p + 1]!;
      vertCoords[d3 + 2] = positions[p + 2]!;
    }
    const vertBvh: IBvh = buildBvhFromPoints(vertCoords, vertCount);

    // 5. Morton-sort and build static Edge BVH.
    const edgeCodes: Uint32Array = new Uint32Array(edgeCount);
    const edgeOrder: Int32Array = new Int32Array(edgeCount);
    for (let i: number = 0; i < edgeCount; ++i) {
      const pa: number = 3 * rawEdgeA[i]!;
      const pb: number = 3 * rawEdgeB[i]!;
      const cx: number = (positions[pa]! + positions[pb]!) * 0.5;
      const cy: number = (positions[pa + 1]! + positions[pb + 1]!) * 0.5;
      const cz: number = (positions[pa + 2]! + positions[pb + 2]!) * 0.5;
      edgeCodes[i] = morton30(
        (cx - mMinX) * invX,
        (cy - mMinY) * invY,
        (cz - mMinZ) * invZ,
      );
      edgeOrder[i] = i;
    }
    radixSortByCode(edgeCodes, edgeOrder, edgeCount);
    const edgeVerts: Int32Array = new Int32Array(2 * edgeCount);
    const edgeBounds: Float64Array = new Float64Array(6 * edgeCount);
    const edgeMid: Float64Array = new Float64Array(4 * edgeCount);
    const edgeDir: Float64Array = new Float64Array(3 * edgeCount);
    const edgeLenSq: Float64Array = new Float64Array(edgeCount);
    const edgeClear: Float64Array = new Float64Array(edgeCount);
    for (let i: number = 0; i < edgeCount; ++i) {
      const src: number = edgeOrder[i]!;
      const ea: number = rawEdgeA[src]!;
      const eb: number = rawEdgeB[src]!;
      const d2: number = 2 * i;
      edgeVerts[d2] = ea;
      edgeVerts[d2 + 1] = eb;
      edgeClear[i] = clearances[ea]!;
      const pa: number = 3 * ea;
      const pb: number = 3 * eb;
      const ax: number = positions[pa]!;
      const ay: number = positions[pa + 1]!;
      const az: number = positions[pa + 2]!;
      const bx: number = positions[pb]!;
      const by: number = positions[pb + 1]!;
      const bz: number = positions[pb + 2]!;
      const dx: number = bx - ax;
      const dy: number = by - ay;
      const dz: number = bz - az;
      const lSq: number = dx * dx + dy * dy + dz * dz;
      const len: number = Math.sqrt(lSq);
      edgeLenSq[i] = lSq;
      const m4: number = 4 * i;
      edgeMid[m4] = (ax + bx) * 0.5;
      edgeMid[m4 + 1] = (ay + by) * 0.5;
      edgeMid[m4 + 2] = (az + bz) * 0.5;
      edgeMid[m4 + 3] = len * 0.5;
      if (len > 1e-15) {
        const invL: number = 1 / len;
        const u3: number = 3 * i;
        edgeDir[u3] = dx * invL;
        edgeDir[u3 + 1] = dy * invL;
        edgeDir[u3 + 2] = dz * invL;
      }
      const b6: number = 6 * i;
      edgeBounds[b6] = ax < bx ? ax : bx;
      edgeBounds[b6 + 1] = ay < by ? ay : by;
      edgeBounds[b6 + 2] = az < bz ? az : bz;
      edgeBounds[b6 + 3] = ax > bx ? ax : bx;
      edgeBounds[b6 + 4] = ay > by ? ay : by;
      edgeBounds[b6 + 5] = az > bz ? az : bz;
    }
    const edgeBvh: IBvh = buildBvhFromBounds(edgeBounds, edgeCount);

    return {
      full,
      minX: rMinX,
      minY: rMinY,
      minZ: rMinZ,
      maxX: rMaxX,
      maxY: rMaxY,
      maxZ: rMaxZ,
      faceBvh,
      triVerts,
      triBounds,
      triNorm,
      triClear,
      vertBvh,
      vertIds,
      vertCoords,
      vertClear,
      edgeBvh,
      edgeVerts,
      edgeBounds,
      edgeMid,
      edgeDir,
      edgeLenSq,
      edgeClear,
    };
  }

  function ensureRoi(sweep: boolean, limit: number, outer: number): IRoiIndex {
    let cMinX: number = Infinity;
    let cMinY: number = Infinity;
    let cMinZ: number = Infinity;
    let cMaxX: number = -Infinity;
    let cMaxY: number = -Infinity;
    let cMaxZ: number = -Infinity;
    for (let i: number = 0; i < count; ++i) {
      const p: number = 3 * i;
      const x: number = positions[p]!;
      const y: number = positions[p + 1]!;
      const z: number = positions[p + 2]!;
      if (x < cMinX) cMinX = x;
      if (x > cMaxX) cMaxX = x;
      if (y < cMinY) cMinY = y;
      if (y > cMaxY) cMaxY = y;
      if (z < cMinZ) cMinZ = z;
      if (z > cMaxZ) cMaxZ = z;
      if (sweep) {
        const ex: number = x + limit * steps[p]!;
        const ey: number = y + limit * steps[p + 1]!;
        const ez: number = z + limit * steps[p + 2]!;
        if (ex < cMinX) cMinX = ex;
        if (ex > cMaxX) cMaxX = ex;
        if (ey < cMinY) cMinY = ey;
        if (ey > cMaxY) cMaxY = ey;
        if (ez < cMinZ) cMinZ = ez;
        if (ez > cMaxZ) cMaxZ = ez;
      }
    }
    const qMinX: number = cMinX - outer;
    const qMinY: number = cMinY - outer;
    const qMinZ: number = cMinZ - outer;
    const qMaxX: number = cMaxX + outer;
    const qMaxY: number = cMaxY + outer;
    const qMaxZ: number = cMaxZ + outer;
    if (roi !== undefined) {
      if (
        roi.full ||
        (qMinX >= roi.minX && qMaxX <= roi.maxX &&
          qMinY >= roi.minY && qMaxY <= roi.maxY &&
          qMinZ >= roi.minZ && qMaxZ <= roi.maxZ)
      ) {
        return roi;
      }
      roi =
        buildRoi(true, -Infinity, -Infinity, -Infinity, Infinity, Infinity, Infinity);
      return roi;
    }
    const pad: number = outer * 4 > ROI_PAD ? outer * 4 : ROI_PAD;
    roi = buildRoi(
      false,
      qMinX - pad,
      qMinY - pad,
      qMinZ - pad,
      qMaxX + pad,
      qMaxY + pad,
      qMaxZ + pad,
    );
    return roi;
  }

  return {
    visit: (sweep, accept, onChunk, initialLimit, margin = 0): void => {
      if (totalTris === 0 || freeFaces.length === 0) return;
      const outer: number = props.outer + margin;
      let activeLimit: number = initialLimit ?? 1;
      const idx: IRoiIndex = ensureRoi(sweep, activeLimit, outer);

      // 1. Cloth freePoints vs static skin triangles.
      if (idx.faceBvh.count > 0) {
        const nBounds: Float64Array = idx.faceBvh.nodeBounds;
        const nLeft: Int32Array = idx.faceBvh.nodeLeft;
        const nRight: Int32Array = idx.faceBvh.nodeRight;
        const tBounds: Float64Array = idx.triBounds;
        const tNorm: Float64Array = idx.triNorm;
        const tVerts: Uint32Array = idx.triVerts;
        const tClear: Float64Array = idx.triClear;
        const pCount: number = freePointIds.length;
        for (let i: number = 0; i < pCount; ++i) {
          const p: number = freePointIds[i]!;
          const p3: number = 3 * p;
          const px: number = positions[p3]!;
          const py: number = positions[p3 + 1]!;
          const pz: number = positions[p3 + 2]!;
          let x0: number = px;
          let x1: number = px;
          let y0: number = py;
          let y1: number = py;
          let z0: number = pz;
          let z1: number = pz;
          const dpx: number = sweep ? steps[p3]! : 0;
          const dpy: number = sweep ? steps[p3 + 1]! : 0;
          const dpz: number = sweep ? steps[p3 + 2]! : 0;
          if (sweep) {
            const ex: number = px + activeLimit * dpx;
            const ey: number = py + activeLimit * dpy;
            const ez: number = pz + activeLimit * dpz;
            if (ex < x0) x0 = ex;
            if (ex > x1) x1 = ex;
            if (ey < y0) y0 = ey;
            if (ey > y1) y1 = ey;
            if (ez < z0) z0 = ez;
            if (ez > z1) z1 = ez;
          }
          x0 -= outer;
          y0 -= outer;
          z0 -= outer;
          x1 += outer;
          y1 += outer;
          z1 += outer;
          let sp: number = 0;
          stack[sp++] = 0;
          let hitAny: boolean = false;
          while (sp > 0) {
            const node: number = stack[--sp]!;
            const b6: number = 6 * node;
            if (
              x1 < nBounds[b6]! || x0 > nBounds[b6 + 3]! ||
              y1 < nBounds[b6 + 1]! || y0 > nBounds[b6 + 4]! ||
              z1 < nBounds[b6 + 2]! || z0 > nBounds[b6 + 5]!
            ) {
              continue;
            }
            const left: number = nLeft[node]!;
            if (left < 0) {
              const start: number = ~left;
              const end: number = nRight[node]!;
              for (let k: number = start; k < end; ++k) {
                const k6: number = 6 * k;
                if (
                  x0 <= tBounds[k6 + 3]! && tBounds[k6]! <= x1 &&
                  y0 <= tBounds[k6 + 4]! && tBounds[k6 + 1]! <= y1 &&
                  z0 <= tBounds[k6 + 5]! && tBounds[k6 + 2]! <= z1
                ) {
                  const n4: number = 4 * k;
                  const nx: number = tNorm[n4]!;
                  const ny: number = tNorm[n4 + 1]!;
                  const nz: number = tNorm[n4 + 2]!;
                  if (nx !== 0 || ny !== 0 || nz !== 0) {
                    const nd: number = tNorm[n4 + 3]!;
                    const d0: number = nx * px + ny * py + nz * pz - nd;
                    const fpGuard: number = 1e-12 * (1 + Math.abs(nd) + Math.abs(px) + Math.abs(py) + Math.abs(pz));
                    if (!sweep) {
                      if (Math.abs(d0) > outer + fpGuard) continue;
                    } else {
                      const d1: number = d0 + activeLimit * (nx * dpx + ny * dpy + nz * dpz);
                      const c: number = tClear[k]! + fpGuard;
                      if ((d0 > c && d1 > c) || (d0 < -c && d1 < -c)) continue;
                    }
                  }
                  const k3: number = 3 * k;
                  accept(false, p, tVerts[k3]!, tVerts[k3 + 1]!, tVerts[k3 + 2]!, tClear[k]!, 0);
                  hitAny = true;
                }
              }
            } else {
              stack[sp++] = nRight[node]!;
              stack[sp++] = left;
            }
          }
          if (sweep && hitAny && onChunk !== undefined) {
            activeLimit = onChunk();
            if (activeLimit <= 0) return;
          }
        }
      }

      // 2. Cloth freeFaces vs unique static skin vertices.
      if (idx.vertBvh.count > 0) {
        const nBounds: Float64Array = idx.vertBvh.nodeBounds;
        const nLeft: Int32Array = idx.vertBvh.nodeLeft;
        const nRight: Int32Array = idx.vertBvh.nodeRight;
        const vCoords: Float64Array = idx.vertCoords;
        const vIds: Int32Array = idx.vertIds;
        const vClear: Float64Array = idx.vertClear;
        const fCount: number = freeFaces.length;
        for (let i: number = 0; i < fCount; ++i) {
          const f3: number = 3 * i;
          const fa: number = freeFaceVerts[f3]!;
          const fb: number = freeFaceVerts[f3 + 1]!;
          const fc: number = freeFaceVerts[f3 + 2]!;
          const pa: number = 3 * fa;
          const pb: number = 3 * fb;
          const pc: number = 3 * fc;
          const ax: number = positions[pa]!;
          const ay: number = positions[pa + 1]!;
          const az: number = positions[pa + 2]!;
          const bx: number = positions[pb]!;
          const by: number = positions[pb + 1]!;
          const bz: number = positions[pb + 2]!;
          const cx: number = positions[pc]!;
          const cy: number = positions[pc + 1]!;
          const cz: number = positions[pc + 2]!;
          let x0: number = ax < bx ? (ax < cx ? ax : cx) : (bx < cx ? bx : cx);
          let x1: number = ax > bx ? (ax > cx ? ax : cx) : (bx > cx ? bx : cx);
          let y0: number = ay < by ? (ay < cy ? ay : cy) : (by < cy ? by : cy);
          let y1: number = ay > by ? (ay > cy ? ay : cy) : (by > cy ? by : cy);
          let z0: number = az < bz ? (az < cz ? az : cz) : (bz < cz ? bz : cz);
          let z1: number = az > bz ? (az > cz ? az : cz) : (bz > cz ? bz : cz);
          if (sweep) {
            const eax: number = ax + activeLimit * steps[pa]!;
            const eay: number = ay + activeLimit * steps[pa + 1]!;
            const eaz: number = az + activeLimit * steps[pa + 2]!;
            if (eax < x0) x0 = eax;
            if (eax > x1) x1 = eax;
            if (eay < y0) y0 = eay;
            if (eay > y1) y1 = eay;
            if (eaz < z0) z0 = eaz;
            if (eaz > z1) z1 = eaz;
            const ebx: number = bx + activeLimit * steps[pb]!;
            const eby: number = by + activeLimit * steps[pb + 1]!;
            const ebz: number = bz + activeLimit * steps[pb + 2]!;
            if (ebx < x0) x0 = ebx;
            if (ebx > x1) x1 = ebx;
            if (eby < y0) y0 = eby;
            if (eby > y1) y1 = eby;
            if (ebz < z0) z0 = ebz;
            if (ebz > z1) z1 = ebz;
            const ecx: number = cx + activeLimit * steps[pc]!;
            const ecy: number = cy + activeLimit * steps[pc + 1]!;
            const ecz: number = cz + activeLimit * steps[pc + 2]!;
            if (ecx < x0) x0 = ecx;
            if (ecx > x1) x1 = ecx;
            if (ecy < y0) y0 = ecy;
            if (ecy > y1) y1 = ecy;
            if (ecz < z0) z0 = ecz;
            if (ecz > z1) z1 = ecz;
          }
          x0 -= outer; y0 -= outer; z0 -= outer;
          x1 += outer; y1 += outer; z1 += outer;
          // Slab that the face sweeps along its starting normal, widened by the outer distance.
          let useSlab: boolean = false;
          let fnx: number = 0;
          let fny: number = 0;
          let fnz: number = 0;
          let slabLow: number = 0;
          let slabHigh: number = 0;
          const e1x: number = bx - ax;
          const e1y: number = by - ay;
          const e1z: number = bz - az;
          const e2x: number = cx - ax;
          const e2y: number = cy - ay;
          const e2z: number = cz - az;
          const snx: number = e1y * e2z - e1z * e2y;
          const sny: number = e1z * e2x - e1x * e2z;
          const snz: number = e1x * e2y - e1y * e2x;
          const snLen: number = Math.hypot(snx, sny, snz);
          if (snLen > 1e-15) {
            const invSn: number = 1 / snLen;
            fnx = snx * invSn;
            fny = sny * invSn;
            fnz = snz * invSn;
            const fnd: number = fnx * ax + fny * ay + fnz * az;
            const slabLimit: number =
              outer + 1e-12 * (1 + Math.abs(fnd) + Math.abs(ax) + Math.abs(ay) + Math.abs(az));
            if (sweep) {
              const ta: number = activeLimit * (fnx * steps[pa]! + fny * steps[pa + 1]! + fnz * steps[pa + 2]!);
              const tb: number = activeLimit * (fnx * steps[pb]! + fny * steps[pb + 1]! + fnz * steps[pb + 2]!);
              const tc: number = activeLimit * (fnx * steps[pc]! + fny * steps[pc + 1]! + fnz * steps[pc + 2]!);
              slabLow = Math.min(0, ta, tb, tc);
              slabHigh = Math.max(0, ta, tb, tc);
            }
            slabLow += fnd - slabLimit;
            slabHigh += fnd + slabLimit;
            useSlab = true;
          }
          let sp: number = 0;
          stack[sp++] = 0;
          let hitAny: boolean = false;
          while (sp > 0) {
            const node: number = stack[--sp]!;
            const b6: number = 6 * node;
            if (
              x1 < nBounds[b6]! || x0 > nBounds[b6 + 3]! ||
              y1 < nBounds[b6 + 1]! || y0 > nBounds[b6 + 4]! ||
              z1 < nBounds[b6 + 2]! || z0 > nBounds[b6 + 5]!
            ) {
              continue;
            }
            if (useSlab) {
              const n0: number = nBounds[b6]!;
              const n1: number = nBounds[b6 + 1]!;
              const n2: number = nBounds[b6 + 2]!;
              const n3: number = nBounds[b6 + 3]!;
              const n4: number = nBounds[b6 + 4]!;
              const n5: number = nBounds[b6 + 5]!;
              if (
                fnx * (fnx > 0 ? n0 : n3) + fny * (fny > 0 ? n1 : n4) + fnz * (fnz > 0 ? n2 : n5) > slabHigh ||
                fnx * (fnx > 0 ? n3 : n0) + fny * (fny > 0 ? n4 : n1) + fnz * (fnz > 0 ? n5 : n2) < slabLow
              ) {
                continue;
              }
            }
            const left: number = nLeft[node]!;
            if (left < 0) {
              const start: number = ~left;
              const end: number = nRight[node]!;
              for (let k: number = start; k < end; ++k) {
                const k3: number = 3 * k;
                const vx: number = vCoords[k3]!;
                if (vx < x0 || vx > x1) continue;
                const vy: number = vCoords[k3 + 1]!;
                if (vy < y0 || vy > y1) continue;
                const vz: number = vCoords[k3 + 2]!;
                if (vz < z0 || vz > z1) continue;
                if (useSlab) {
                  const height: number = fnx * vx + fny * vy + fnz * vz;
                  if (height < slabLow || height > slabHigh) continue;
                }
                accept(false, vIds[k]!, fa, fb, fc, vClear[k]!, 0);
                hitAny = true;
              }
            } else {
              stack[sp++] = nRight[node]!;
              stack[sp++] = left;
            }
          }
          if (sweep && hitAny && onChunk !== undefined) {
            activeLimit = onChunk();
            if (activeLimit <= 0) return;
          }
        }
      }

      // 3. Cloth looseEdges vs unique static skin edges.
      if (idx.edgeBvh.count > 0) {
        const nBounds: Float64Array = idx.edgeBvh.nodeBounds;
        const nLeft: Int32Array = idx.edgeBvh.nodeLeft;
        const nRight: Int32Array = idx.edgeBvh.nodeRight;
        const eBounds: Float64Array = idx.edgeBounds;
        const eVerts: Int32Array = idx.edgeVerts;
        const eMid: Float64Array = idx.edgeMid;
        const eDir: Float64Array = idx.edgeDir;
        const eLenSq: Float64Array = idx.edgeLenSq;
        const eClear: Float64Array = idx.edgeClear;
        const eCount: number = looseEdges.length;
        const outerGuard: number = outer + 1e-12;
        const outerGuardSq: number = outerGuard * outerGuard;
        for (let i: number = 0; i < eCount; ++i) {
          const e2: number = 2 * i;
          const ea: number = looseEdgeVerts[e2]!;
          const eb: number = looseEdgeVerts[e2 + 1]!;
          const pa: number = 3 * ea;
          const pb: number = 3 * eb;
          const ax: number = positions[pa]!;
          const ay: number = positions[pa + 1]!;
          const az: number = positions[pa + 2]!;
          const bx: number = positions[pb]!;
          const by: number = positions[pb + 1]!;
          const bz: number = positions[pb + 2]!;
          let x0: number = ax < bx ? ax : bx;
          let x1: number = ax > bx ? ax : bx;
          let y0: number = ay < by ? ay : by;
          let y1: number = ay > by ? ay : by;
          let z0: number = az < bz ? az : bz;
          let z1: number = az > bz ? az : bz;
          if (sweep) {
            const eax: number = ax + activeLimit * steps[pa]!;
            const eay: number = ay + activeLimit * steps[pa + 1]!;
            const eaz: number = az + activeLimit * steps[pa + 2]!;
            if (eax < x0) x0 = eax;
            if (eax > x1) x1 = eax;
            if (eay < y0) y0 = eay;
            if (eay > y1) y1 = eay;
            if (eaz < z0) z0 = eaz;
            if (eaz > z1) z1 = eaz;
            const ebx: number = bx + activeLimit * steps[pb]!;
            const eby: number = by + activeLimit * steps[pb + 1]!;
            const ebz: number = bz + activeLimit * steps[pb + 2]!;
            if (ebx < x0) x0 = ebx;
            if (ebx > x1) x1 = ebx;
            if (eby < y0) y0 = eby;
            if (eby > y1) y1 = eby;
            if (ebz < z0) z0 = ebz;
            if (ebz > z1) z1 = ebz;
          }
          x0 -= outer;
          y0 -= outer;
          z0 -= outer;
          x1 += outer;
          y1 += outer;
          z1 += outer;
          const cmx: number = (ax + bx) * 0.5;
          const cmy: number = (ay + by) * 0.5;
          const cmz: number = (az + bz) * 0.5;
          const cdx: number = bx - ax;
          const cdy: number = by - ay;
          const cdz: number = bz - az;
          const cLen: number = Math.hypot(cdx, cdy, cdz);
          const cHalfPlusOuter: number = cLen * 0.5 + outerGuard;
          const invCLen: number = cLen > 1e-15 ? 1 / cLen : 0;
          const cux: number = cdx * invCLen;
          const cuy: number = cdy * invCLen;
          const cuz: number = cdz * invCLen;
          const lenScale: number = looseEdgeScaleArr[i]!;
          let sp: number = 0;
          stack[sp++] = 0;
          let hitAny: boolean = false;
          while (sp > 0) {
            const node: number = stack[--sp]!;
            const b6: number = 6 * node;
            if (
              x1 < nBounds[b6]! || x0 > nBounds[b6 + 3]! ||
              y1 < nBounds[b6 + 1]! || y0 > nBounds[b6 + 4]! ||
              z1 < nBounds[b6 + 2]! || z0 > nBounds[b6 + 5]!
            ) {
              continue;
            }
            const left: number = nLeft[node]!;
            if (left < 0) {
              const start: number = ~left;
              const end: number = nRight[node]!;
              for (let k: number = start; k < end; ++k) {
                const k6: number = 6 * k;
                if (
                  x0 <= eBounds[k6 + 3]! && eBounds[k6]! <= x1 &&
                  y0 <= eBounds[k6 + 4]! && eBounds[k6 + 1]! <= y1 &&
                  z0 <= eBounds[k6 + 5]! && eBounds[k6 + 2]! <= z1
                ) {
                  const m4: number = 4 * k;
                  const mx: number = eMid[m4]! - cmx;
                  const my: number = eMid[m4 + 1]! - cmy;
                  const mz: number = eMid[m4 + 2]! - cmz;
                  if (!sweep) {
                    const rSum: number = cHalfPlusOuter + eMid[m4 + 3]!;
                    if (mx * mx + my * my + mz * mz > rSum * rSum) continue;
                  }
                  if (invCLen > 0) {
                    const u3: number = 3 * k;
                    const sux: number = eDir[u3]!;
                    const suy: number = eDir[u3 + 1]!;
                    const suz: number = eDir[u3 + 2]!;
                    const crossX: number = cuy * suz - cuz * suy;
                    const crossY: number = cuz * sux - cux * suz;
                    const crossZ: number = cux * suy - cuy * sux;
                    const crossSq: number = crossX * crossX + crossY * crossY + crossZ * crossZ;
                    if (crossSq > 1e-8) {
                      let lineDot: number = crossX * mx + crossY * my + crossZ * mz;
                      if (sweep) {
                        // Take off what the moving edge covers along the common normal.
                        const ta: number = activeLimit *
                          (crossX * steps[pa]! + crossY * steps[pa + 1]! + crossZ * steps[pa + 2]!);
                        const tb: number = activeLimit *
                          (crossX * steps[pb]! + crossY * steps[pb + 1]! + crossZ * steps[pb + 2]!);
                        const low: number = ta < tb ? (ta < 0 ? ta : 0) : (tb < 0 ? tb : 0);
                        const high: number = ta > tb ? (ta > 0 ? ta : 0) : (tb > 0 ? tb : 0);
                        lineDot = lineDot < low ? lineDot - low : lineDot > high ? lineDot - high : 0;
                      }
                      if (lineDot * lineDot > crossSq * outerGuardSq) continue;
                    }
                  }
                  const k2: number = 2 * k;
                  accept(true, ea, eb, eVerts[k2]!, eVerts[k2 + 1]!, eClear[k]!, lenScale * eLenSq[k]!);
                  hitAny = true;
                }
              }
            } else {
              stack[sp++] = nRight[node]!;
              stack[sp++] = left;
            }
          }
          if (sweep && hitAny && onChunk !== undefined) {
            activeLimit = onChunk();
            if (activeLimit <= 0) return;
          }
        }
      }
    },
  };
}
const LEAF_SIZE: number = 8;

const ROI_PAD: number = 0.35;

interface IBvh {
  readonly count: number;
  readonly nodeBounds: Float64Array;
  readonly nodeLeft: Int32Array;
  readonly nodeRight: Int32Array;
}

interface IRoiIndex {
  readonly full: boolean;
  readonly minX: number;
  readonly minY: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly maxZ: number;
  readonly faceBvh: IBvh;
  readonly triVerts: Uint32Array;
  readonly triBounds: Float64Array;
  readonly triNorm: Float64Array;
  readonly triClear: Float64Array;
  readonly vertBvh: IBvh;
  readonly vertIds: Int32Array;
  readonly vertCoords: Float64Array;
  readonly vertClear: Float64Array;
  readonly edgeBvh: IBvh;
  readonly edgeVerts: Int32Array;
  readonly edgeBounds: Float64Array;
  readonly edgeMid: Float64Array;
  readonly edgeDir: Float64Array;
  readonly edgeLenSq: Float64Array;
  readonly edgeClear: Float64Array;
}

function expandBits10(raw: number): number {
  let v: number = raw < 0 ? 0 : raw > 1023 ? 1023 : raw | 0;
  v = (v | (v << 16)) & 0x030000ff;
  v = (v | (v << 8)) & 0x0300f00f;
  v = (v | (v << 4)) & 0x030c30c3;
  v = (v | (v << 2)) & 0x09249249;
  return v;
}

function morton30(x: number, y: number, z: number): number {
  return (expandBits10(x) |
    (expandBits10(y) <<
    1) |
    (expandBits10(z) <<
    2)) >>>
    0;
}

function radixSortByCode(
  codes: Uint32Array,
  order: Int32Array,
  count: number,
): void {
  if (count <= 1) return;
  const counts: Int32Array = new Int32Array(1024);
  const tmpOrder: Int32Array = new Int32Array(count);
  const tmpCodes: Uint32Array = new Uint32Array(count);
  let srcCodes: Uint32Array = codes;
  let dstCodes: Uint32Array = tmpCodes;
  let srcOrder: Int32Array = order;
  let dstOrder: Int32Array = tmpOrder;
  for (let shift: number = 0; shift < 30; shift += 10) {
    counts.fill(0);
    for (let i: number = 0; i < count; ++i)
      ++counts[(srcCodes[i]! >>>
      shift) &
      1023]!;
    let sum: number = 0;
    for (let b: number = 0; b < 1024; ++b) {
      const c: number = counts[b]!;
      counts[b] = sum;
      sum += c;
    }
    for (let i: number = 0; i < count; ++i) {
      const code: number = srcCodes[i]!;
      const pos: number = counts[(code >>> shift) & 1023]!++;
      dstCodes[pos] = code;
      dstOrder[pos] = srcOrder[i]!;
    }
    const sc = srcCodes;
    srcCodes = dstCodes;
    dstCodes = sc;
    const so = srcOrder;
    srcOrder = dstOrder;
    dstOrder = so;
  }
  // 3 passes => result is in tmpOrder; copy back into `order`.
  order.set(srcOrder);
}

function buildBvhFromBounds(primBounds: Float64Array, count: number): IBvh {
  if (count === 0) {
    return {
      count: 0,
      nodeBounds: new Float64Array(0),
      nodeLeft: new Int32Array(0),
      nodeRight: new Int32Array(0),
    };
  }
  const maxNodes: number = Math.max(1, count);
  const nodeBounds: Float64Array = new Float64Array(6 * maxNodes);
  const nodeLeft: Int32Array = new Int32Array(maxNodes);
  const nodeRight: Int32Array = new Int32Array(maxNodes);
  let nextNode: number = 0;

  function build(start: number, end: number): number {
    const node: number = nextNode++;
    const b6: number = 6 * node;
    if (end - start <= LEAF_SIZE) {
      nodeLeft[node] = ~start;
      nodeRight[node] = end;
      let x0: number = Infinity;
      let y0: number = Infinity;
      let z0: number = Infinity;
      let x1: number = -Infinity;
      let y1: number = -Infinity;
      let z1: number = -Infinity;
      for (let i: number = start; i < end; ++i) {
        const p6: number = 6 * i;
        if (primBounds[p6]! < x0) x0 = primBounds[p6]!;
        if (primBounds[p6 + 1]! < y0) y0 = primBounds[p6 + 1]!;
        if (primBounds[p6 + 2]! < z0) z0 = primBounds[p6 + 2]!;
        if (primBounds[p6 + 3]! > x1) x1 = primBounds[p6 + 3]!;
        if (primBounds[p6 + 4]! > y1) y1 = primBounds[p6 + 4]!;
        if (primBounds[p6 + 5]! > z1) z1 = primBounds[p6 + 5]!;
      }
      nodeBounds[b6] = x0;
      nodeBounds[b6 + 1] = y0;
      nodeBounds[b6 + 2] = z0;
      nodeBounds[b6 + 3] = x1;
      nodeBounds[b6 + 4] = y1;
      nodeBounds[b6 + 5] = z1;
      return node;
    }
    const mid: number = (start + end) >>> 1;
    const left: number = build(start, mid);
    const right: number = build(mid, end);
    nodeLeft[node] = left;
    nodeRight[node] = right;
    const l6: number = 6 * left;
    const r6: number = 6 * right;
    nodeBounds[b6] =
      nodeBounds[l6]! < nodeBounds[r6]! ? nodeBounds[l6]! : nodeBounds[r6]!;
    nodeBounds[b6 +
      1] =
      nodeBounds[l6 + 1]! < nodeBounds[r6 + 1]! ? nodeBounds[l6 + 1]! : nodeBounds[r6 + 1]!;
    nodeBounds[b6 +
      2] =
      nodeBounds[l6 + 2]! < nodeBounds[r6 + 2]! ? nodeBounds[l6 + 2]! : nodeBounds[r6 + 2]!;
    nodeBounds[b6 +
      3] =
      nodeBounds[l6 + 3]! > nodeBounds[r6 + 3]! ? nodeBounds[l6 + 3]! : nodeBounds[r6 + 3]!;
    nodeBounds[b6 +
      4] =
      nodeBounds[l6 + 4]! > nodeBounds[r6 + 4]! ? nodeBounds[l6 + 4]! : nodeBounds[r6 + 4]!;
    nodeBounds[b6 +
      5] =
      nodeBounds[l6 + 5]! > nodeBounds[r6 + 5]! ? nodeBounds[l6 + 5]! : nodeBounds[r6 + 5]!;
    return node;
  }

  build(0, count);
  return { count, nodeBounds, nodeLeft, nodeRight };
}

function buildBvhFromPoints(coords: Float64Array, count: number): IBvh {
  if (count === 0) {
    return {
      count: 0,
      nodeBounds: new Float64Array(0),
      nodeLeft: new Int32Array(0),
      nodeRight: new Int32Array(0),
    };
  }
  const maxNodes: number = Math.max(1, count);
  const nodeBounds: Float64Array = new Float64Array(6 * maxNodes);
  const nodeLeft: Int32Array = new Int32Array(maxNodes);
  const nodeRight: Int32Array = new Int32Array(maxNodes);
  let nextNode: number = 0;

  function build(start: number, end: number): number {
    const node: number = nextNode++;
    const b6: number = 6 * node;
    if (end - start <= LEAF_SIZE) {
      nodeLeft[node] = ~start;
      nodeRight[node] = end;
      let x0: number = Infinity;
      let y0: number = Infinity;
      let z0: number = Infinity;
      let x1: number = -Infinity;
      let y1: number = -Infinity;
      let z1: number = -Infinity;
      for (let i: number = start; i < end; ++i) {
        const p3: number = 3 * i;
        const x: number = coords[p3]!;
        const y: number = coords[p3 + 1]!;
        const z: number = coords[p3 + 2]!;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        if (z < z0) z0 = z;
        if (z > z1) z1 = z;
      }
      nodeBounds[b6] = x0;
      nodeBounds[b6 + 1] = y0;
      nodeBounds[b6 + 2] = z0;
      nodeBounds[b6 + 3] = x1;
      nodeBounds[b6 + 4] = y1;
      nodeBounds[b6 + 5] = z1;
      return node;
    }
    const mid: number = (start + end) >>> 1;
    const left: number = build(start, mid);
    const right: number = build(mid, end);
    nodeLeft[node] = left;
    nodeRight[node] = right;
    const l6: number = 6 * left;
    const r6: number = 6 * right;
    nodeBounds[b6] =
      nodeBounds[l6]! < nodeBounds[r6]! ? nodeBounds[l6]! : nodeBounds[r6]!;
    nodeBounds[b6 +
      1] =
      nodeBounds[l6 + 1]! < nodeBounds[r6 + 1]! ? nodeBounds[l6 + 1]! : nodeBounds[r6 + 1]!;
    nodeBounds[b6 +
      2] =
      nodeBounds[l6 + 2]! < nodeBounds[r6 + 2]! ? nodeBounds[l6 + 2]! : nodeBounds[r6 + 2]!;
    nodeBounds[b6 +
      3] =
      nodeBounds[l6 + 3]! > nodeBounds[r6 + 3]! ? nodeBounds[l6 + 3]! : nodeBounds[r6 + 3]!;
    nodeBounds[b6 +
      4] =
      nodeBounds[l6 + 4]! > nodeBounds[r6 + 4]! ? nodeBounds[l6 + 4]! : nodeBounds[r6 + 4]!;
    nodeBounds[b6 +
      5] =
      nodeBounds[l6 + 5]! > nodeBounds[r6 + 5]! ? nodeBounds[l6 + 5]! : nodeBounds[r6 + 5]!;
    return node;
  }

  build(0, count);
  return { count, nodeBounds, nodeLeft, nodeRight };
}
