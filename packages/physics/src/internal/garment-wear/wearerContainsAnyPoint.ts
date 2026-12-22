import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMeshInspectionOperations,
} from "@automovie/geometry";
import type { IAutoMovieGarmentSupport } from "@automovie/interface";

const createMeshWindingQuery =
  AutoMovieGeometryMeshInspectionOperations.createMeshWindingQuery;
const orient2d = AutoMovieGeometryBinary64Operations.orient2d;
const orient3d = AutoMovieGeometryBinary64Operations.orient3d;

/** Matches `createMeshWindingQuery`'s surface slack as a share of doubled area. */
const SURFACE_EPSILON: number = 1e-9;
/** Matches `createMeshWindingQuery`'s minimum doubled area for a usable plane. */
const PLANE_NORMAL_EPSILON: number = 1e-12;
/** Above this triangle count, use the exact closed-mesh spatial ray-winding path. */
const LARGE_MESH_TRIANGLES: number = 4096;
/** 2D YZ grid resolution per axis for binning triangles overlapping candidate points. */
const GRID_DIM: number = 128;

/**
 * Return true if any XYZ point in `placed` lies strictly inside `wearer`
 * (matching `createMeshWindingQuery(wearer)(point).inside`).
 *
 * For small meshes, delegates directly to `createMeshWindingQuery`. For large
 * meshes (such as detailed human skins with millions of triangles), first
 * rejects points strictly outside the wearer's axis-aligned bounding box,
 * verifies exact closed orientation (`partial M = 0`) via half-edge
 * cancellation, and evaluates exact integer winding numbers along `+X` using
 * Shewchuk's adaptive-precision `orient2d`/`orient3d` with Edelsbrunner-Mucke
 * Simulation of Simplicity (`q = (py + eps, pz + eps^2)`), falling back to
 * `createMeshWindingQuery` if the mesh has open boundary edges.
 */
export function wearerContainsAnyPoint(
  wearer: Pick<IAutoMovieGarmentSupport["wearer"], "positions" | "indices">,
  placed: ArrayLike<number>,
  forceFastPathForTest: boolean = false,
): boolean {
  const wPos: ArrayLike<number> = wearer.positions;
  const wIdx: ArrayLike<number> = wearer.indices;
  const triCount: number = Math.floor(wIdx.length / 3);
  if (triCount === 0 || placed.length < 3) return false;

  if (!forceFastPathForTest && triCount < LARGE_MESH_TRIANGLES) {
    return fallbackContainsAnyPoint(wPos, wIdx, placed);
  }

  // 1. Exact AABB pre-filter: points strictly outside the wearer's bounding box
  //    have exact solid-angle winding number 0 and cannot lie on any triangle.
  const vertCount: number = Math.floor(wPos.length / 3);
  let wMinX: number = Infinity;
  let wMinY: number = Infinity;
  let wMinZ: number = Infinity;
  let wMaxX: number = -Infinity;
  let wMaxY: number = -Infinity;
  let wMaxZ: number = -Infinity;
  for (let i: number = 0; i < wPos.length; i += 3) {
    const x: number = wPos[i]!;
    const y: number = wPos[i + 1]!;
    const z: number = wPos[i + 2]!;
    if (x < wMinX) wMinX = x;
    if (x > wMaxX) wMaxX = x;
    if (y < wMinY) wMinY = y;
    if (y > wMaxY) wMaxY = y;
    if (z < wMinZ) wMinZ = z;
    if (z > wMaxZ) wMaxZ = z;
  }

  const candIdx: number[] = [];
  let cMinY: number = Infinity;
  let cMaxY: number = -Infinity;
  let cMinZ: number = Infinity;
  let cMaxZ: number = -Infinity;
  for (let i: number = 0; i < placed.length; i += 3) {
    const px: number = placed[i]!;
    const py: number = placed[i + 1]!;
    const pz: number = placed[i + 2]!;
    if (
      px < wMinX || px > wMaxX ||
      py < wMinY || py > wMaxY ||
      pz < wMinZ || pz > wMaxZ
    ) {
      continue;
    }
    candIdx.push(i);
    if (py < cMinY) cMinY = py;
    if (py > cMaxY) cMaxY = py;
    if (pz < cMinZ) cMinZ = pz;
    if (pz > cMaxZ) cMaxZ = pz;
  }
  if (candIdx.length === 0) return false;

  // 2. Verify exact closedness (every undirected edge has zero net directed count).
  if (!isClosedOrientedMesh(wIdx, vertCount, triCount)) {
    return fallbackContainsAnyPoint(wPos, wIdx, placed);
  }

  // 3. Bin all wearer triangles whose YZ projection overlaps the candidate YZ box
  //    (padded slightly for onTriangle surface checks) into a 2D YZ grid.
  const surfPad: number = 1e-4;
  const gMinY: number = cMinY - surfPad;
  const gMaxY: number = cMaxY + surfPad;
  const gMinZ: number = cMinZ - surfPad;
  const gMaxZ: number = cMaxZ + surfPad;
  const spanY: number = gMaxY - gMinY;
  const spanZ: number = gMaxZ - gMinZ;
  const invY: number = spanY > 0 ? GRID_DIM / spanY : 0;
  const invZ: number = spanZ > 0 ? GRID_DIM / spanZ : 0;
  const numCells: number = GRID_DIM * GRID_DIM;
  const cellCounts: Int32Array = new Int32Array(numCells);

  // Pass 1: collect active triangles overlapping candidate YZ box and count cell entries.
  const activeTris: number[] = [];
  for (let t: number = 0; t < triCount; ++t) {
    const t3: number = 3 * t;
    const ia: number = 3 * wIdx[t3]!;
    const ib: number = 3 * wIdx[t3 + 1]!;
    const ic: number = 3 * wIdx[t3 + 2]!;
    const ay: number = wPos[ia + 1]!;
    const by: number = wPos[ib + 1]!;
    const cy: number = wPos[ic + 1]!;
    const tMinY: number = ay < by ? (ay < cy ? ay : cy) : (by < cy ? by : cy);
    const tMaxY: number = ay > by ? (ay > cy ? ay : cy) : (by > cy ? by : cy);
    if (tMaxY < gMinY || tMinY > gMaxY) continue;
    const az: number = wPos[ia + 2]!;
    const bz: number = wPos[ib + 2]!;
    const cz: number = wPos[ic + 2]!;
    const tMinZ: number = az < bz ? (az < cz ? az : cz) : (bz < cz ? bz : cz);
    const tMaxZ: number = az > bz ? (az > cz ? az : cz) : (bz > cz ? bz : cz);
    if (tMaxZ < gMinZ || tMinZ > gMaxZ) continue;
    activeTris.push(t);
    const iy0: number = clampCell(Math.floor((tMinY - surfPad - gMinY) * invY));
    const iy1: number = clampCell(Math.floor((tMaxY + surfPad - gMinY) * invY));
    const iz0: number = clampCell(Math.floor((tMinZ - surfPad - gMinZ) * invZ));
    const iz1: number = clampCell(Math.floor((tMaxZ + surfPad - gMinZ) * invZ));
    for (let iy: number = iy0; iy <= iy1; ++iy) {
      const row: number = iy * GRID_DIM;
      for (let iz: number = iz0; iz <= iz1; ++iz) ++cellCounts[row + iz]!;
    }
  }
  if (activeTris.length === 0) return false;

  const cellOffsets: Int32Array = new Int32Array(numCells + 1);
  for (let c: number = 0; c < numCells; ++c) {
    cellOffsets[c + 1] = cellOffsets[c]! + cellCounts[c]!;
  }
  const cellEntries: Int32Array = new Int32Array(cellOffsets[numCells]!);
  const cellWrite: Int32Array = cellOffsets.slice(0, numCells);

  for (let k: number = 0; k < activeTris.length; ++k) {
    const t: number = activeTris[k]!;
    const t3: number = 3 * t;
    const ia: number = 3 * wIdx[t3]!;
    const ib: number = 3 * wIdx[t3 + 1]!;
    const ic: number = 3 * wIdx[t3 + 2]!;
    const ay: number = wPos[ia + 1]!;
    const by: number = wPos[ib + 1]!;
    const cy: number = wPos[ic + 1]!;
    const az: number = wPos[ia + 2]!;
    const bz: number = wPos[ib + 2]!;
    const cz: number = wPos[ic + 2]!;
    const tMinY: number = ay < by ? (ay < cy ? ay : cy) : (by < cy ? by : cy);
    const tMaxY: number = ay > by ? (ay > cy ? ay : cy) : (by > cy ? by : cy);
    const tMinZ: number = az < bz ? (az < cz ? az : cz) : (bz < cz ? bz : cz);
    const tMaxZ: number = az > bz ? (az > cz ? az : cz) : (bz > cz ? bz : cz);
    const iy0: number = clampCell(Math.floor((tMinY - surfPad - gMinY) * invY));
    const iy1: number = clampCell(Math.floor((tMaxY + surfPad - gMinY) * invY));
    const iz0: number = clampCell(Math.floor((tMinZ - surfPad - gMinZ) * invZ));
    const iz1: number = clampCell(Math.floor((tMaxZ + surfPad - gMinZ) * invZ));
    for (let iy: number = iy0; iy <= iy1; ++iy) {
      const row: number = iy * GRID_DIM;
      for (let iz: number = iz0; iz <= iz1; ++iz) {
        const cell: number = row + iz;
        cellEntries[cellWrite[cell]!++] = t;
      }
    }
  }

  // 4. Evaluate exact winding number for each candidate point.
  for (let ci: number = 0; ci < candIdx.length; ++ci) {
    const idx: number = candIdx[ci]!;
    const px: number = placed[idx]!;
    const py: number = placed[idx + 1]!;
    const pz: number = placed[idx + 2]!;
    const iy: number = clampCell(Math.floor((py - gMinY) * invY));
    const iz: number = clampCell(Math.floor((pz - gMinZ) * invZ));
    const cell: number = iy * GRID_DIM + iz;
    const start: number = cellOffsets[cell]!;
    const end: number = cellOffsets[cell + 1]!;
    let onSurface: boolean = false;
    let winding: number = 0;
    for (let e: number = start; e < end; ++e) {
      const t3: number = 3 * cellEntries[e]!;
      const ia: number = 3 * wIdx[t3]!;
      const ib: number = 3 * wIdx[t3 + 1]!;
      const ic: number = 3 * wIdx[t3 + 2]!;
      const ax: number = wPos[ia]!;
      const ay: number = wPos[ia + 1]!;
      const az: number = wPos[ia + 2]!;
      const bx: number = wPos[ib]!;
      const by: number = wPos[ib + 1]!;
      const bz: number = wPos[ib + 2]!;
      const cx: number = wPos[ic]!;
      const cy: number = wPos[ic + 1]!;
      const cz: number = wPos[ic + 2]!;

      const tMaxX: number = ax > bx ? (ax > cx ? ax : cx) : (bx > cx ? bx : cx);
      if (tMaxX < px - surfPad) continue;
      const tMinY: number = ay < by ? (ay < cy ? ay : cy) : (by < cy ? by : cy);
      const tMaxY: number = ay > by ? (ay > cy ? ay : cy) : (by > cy ? by : cy);
      if (tMaxY < py - surfPad || tMinY > py + surfPad) continue;
      const tMinZ: number = az < bz ? (az < cz ? az : cz) : (bz < cz ? bz : cz);
      const tMaxZ: number = az > bz ? (az > cz ? az : cz) : (bz > cz ? bz : cz);
      if (tMaxZ < pz - surfPad || tMinZ > pz + surfPad) continue;

      const tMinX: number = ax < bx ? (ax < cx ? ax : cx) : (bx < cx ? bx : cx);
      if (tMinX <= px + surfPad) {
        const abx: number = bx - ax;
        const aby: number = by - ay;
        const abz: number = bz - az;
        const acx: number = cx - ax;
        const acy: number = cy - ay;
        const acz: number = cz - az;
        const nx: number = aby * acz - abz * acy;
        const ny: number = abz * acx - abx * acz;
        const nz: number = abx * acy - aby * acx;
        const area2: number = Math.hypot(nx, ny, nz);
        if (area2 > PLANE_NORMAL_EPSILON) {
          const slack: number = SURFACE_EPSILON * area2;
          const ux: number = ax - px;
          const uy: number = ay - py;
          const uz: number = az - pz;
          if (Math.abs(ux * nx + uy * ny + uz * nz) <= slack) {
            const vx: number = bx - px;
            const vy: number = by - py;
            const vz: number = bz - pz;
            const wx: number = cx - px;
            const wy: number = cy - py;
            const wz: number = cz - pz;
            if (
              edgeSide(ux, uy, uz, vx, vy, vz, nx, ny, nz) >= -slack &&
              edgeSide(vx, vy, vz, wx, wy, wz, nx, ny, nz) >= -slack &&
              edgeSide(wx, wy, wz, ux, uy, uz, nx, ny, nz) >= -slack
            ) {
              onSurface = true;
              break;
            }
          }
        }
      }

      if (tMaxX < px || tMaxY < py || tMinY > py || tMaxZ < pz || tMinZ > pz) {
        continue;
      }
      const tri2d: number = orient2d(ay, az, by, bz, cy, cz);
      if (tri2d === 0) continue;
      if (tri2d > 0) {
        if (
          perturbedEdgeSign(ay, az, by, bz, py, pz) <= 0 ||
          perturbedEdgeSign(by, bz, cy, cz, py, pz) <= 0 ||
          perturbedEdgeSign(cy, cz, ay, az, py, pz) <= 0
        ) {
          continue;
        }
        const side3d: number = orient3d(ax, ay, az, bx, by, bz, cx, cy, cz, px, py, pz);
        if (side3d > 0) {
          ++winding;
        } else if (side3d === 0) {
          const ny: number = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
          const nz: number = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
          if (-ny > 0 || (ny === 0 && -nz > 0)) ++winding;
        }
      } else {
        if (
          perturbedEdgeSign(ay, az, by, bz, py, pz) >= 0 ||
          perturbedEdgeSign(by, bz, cy, cz, py, pz) >= 0 ||
          perturbedEdgeSign(cy, cz, ay, az, py, pz) >= 0
        ) {
          continue;
        }
        const side3d: number = orient3d(ax, ay, az, bx, by, bz, cx, cy, cz, px, py, pz);
        if (side3d < 0) {
          --winding;
        } else if (side3d === 0) {
          const ny: number = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
          const nz: number = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
          if (-ny < 0 || (ny === 0 && -nz < 0)) --winding;
        }
      }
    }
    if (!onSurface && Math.abs(winding) >= 1) return true;
  }
  return false;
}

function clampCell(index: number): number {
  return index < 0 ? 0 : index >= GRID_DIM ? GRID_DIM - 1 : index;
}

/**
 * Exact sign of `orient2d(u, v, (py + eps, pz + eps^2))` as `eps -> 0+`.
 * Strictly antisymmetric under `(u, v) <-> (v, u)` and nonzero for every
 * non-degenerate edge (`u !== v`).
 */
function perturbedEdgeSign(
  uy: number,
  uz: number,
  vy: number,
  vz: number,
  py: number,
  pz: number,
): number {
  const d0: number = orient2d(uy, uz, vy, vz, py, pz);
  if (d0 !== 0) return d0 > 0 ? 1 : -1;
  const d1: number = uz - vz;
  if (d1 !== 0) return d1 > 0 ? 1 : -1;
  const d2: number = vy - uy;
  return d2 > 0 ? 1 : d2 < 0 ? -1 : 0;
}

function edgeSide(
  sx: number,
  sy: number,
  sz: number,
  ex: number,
  ey: number,
  ez: number,
  nx: number,
  ny: number,
  nz: number,
): number {
  const dx: number = ex - sx;
  const dy: number = ey - sy;
  const dz: number = ez - sz;
  return (
    (dy * -sz - dz * -sy) * nx +
    (dz * -sx - dx * -sz) * ny +
    (dx * -sy - dy * -sx) * nz
  );
}

/**
 * Verify exact closed orientation (`partial M = 0`): every undirected edge
 * `{lo, hi}` has equal numbers of `(lo -> hi)` and `(hi -> lo)` half-edges.
 */
function isClosedOrientedMesh(
  indices: ArrayLike<number>,
  vertCount: number,
  triCount: number,
): boolean {
  const counts: Int32Array = new Int32Array(vertCount);
  let edgeTotal: number = 0;
  for (let t: number = 0; t < triCount; ++t) {
    const t3: number = 3 * t;
    const a: number = indices[t3]!;
    const b: number = indices[t3 + 1]!;
    const c: number = indices[t3 + 2]!;
    if (a < 0 || a >= vertCount || b < 0 || b >= vertCount || c < 0 || c >= vertCount) {
      return false;
    }
    if (a !== b) { ++counts[a < b ? a : b]!; ++edgeTotal; }
    if (b !== c) { ++counts[b < c ? b : c]!; ++edgeTotal; }
    if (c !== a) { ++counts[c < a ? c : a]!; ++edgeTotal; }
  }
  const offsets: Int32Array = new Int32Array(vertCount + 1);
  for (let v: number = 0; v < vertCount; ++v) {
    offsets[v + 1] = offsets[v]! + counts[v]!;
  }
  const hiList: Int32Array = new Int32Array(edgeTotal);
  const dirList: Int8Array = new Int8Array(edgeTotal);
  const write: Int32Array = offsets.slice(0, vertCount);
  for (let t: number = 0; t < triCount; ++t) {
    const t3: number = 3 * t;
    const a: number = indices[t3]!;
    const b: number = indices[t3 + 1]!;
    const c: number = indices[t3 + 2]!;
    if (a !== b) {
      const lo: number = a < b ? a : b;
      const at: number = write[lo]!++;
      hiList[at] = a < b ? b : a;
      dirList[at] = a < b ? 1 : -1;
    }
    if (b !== c) {
      const lo: number = b < c ? b : c;
      const at: number = write[lo]!++;
      hiList[at] = b < c ? c : b;
      dirList[at] = b < c ? 1 : -1;
    }
    if (c !== a) {
      const lo: number = c < a ? c : a;
      const at: number = write[lo]!++;
      hiList[at] = c < a ? a : c;
      dirList[at] = c < a ? 1 : -1;
    }
  }
  for (let v: number = 0; v < vertCount; ++v) {
    const start: number = offsets[v]!;
    const end: number = offsets[v + 1]!;
    if (end <= start) continue;
    for (let i: number = start + 1; i < end; ++i) {
      const kh: number = hiList[i]!;
      const kd: number = dirList[i]!;
      let j: number = i - 1;
      while (j >= start && hiList[j]! > kh) {
        hiList[j + 1] = hiList[j]!;
        dirList[j + 1] = dirList[j]!;
        --j;
      }
      hiList[j + 1] = kh;
      dirList[j + 1] = kd;
    }
    let i: number = start;
    while (i < end) {
      const target: number = hiList[i]!;
      let net: number = dirList[i]!;
      ++i;
      while (i < end && hiList[i] === target) {
        net += dirList[i]!;
        ++i;
      }
      if (net !== 0) return false;
    }
  }
  return true;
}

function fallbackContainsAnyPoint(
  wPos: ArrayLike<number>,
  wIdx: ArrayLike<number>,
  placed: ArrayLike<number>,
): boolean {
  const winding = createMeshWindingQuery({
    positions: Array.from(wPos),
    indices: Array.from(wIdx),
    normals: null,
    uvs: null,
    skin: null,
  });
  for (let i: number = 0; i < placed.length; i += 3) {
    if (winding([placed[i]!, placed[i + 1]!, placed[i + 2]!]).inside) return true;
  }
  return false;
}
