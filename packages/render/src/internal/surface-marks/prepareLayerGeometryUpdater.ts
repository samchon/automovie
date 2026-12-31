import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";

import { advanceStampEpoch } from "./advanceStampEpoch";
import { mergeAttributeUpdateRanges } from "./mergeAttributeUpdateRanges";

/**
 * Incremental normal recomputation and partial GPU upload range tracking for
 * a staged surface layer.
 *
 * Accumulates dirty incident triangles in ascending source triangle order so
 * binary32 normal sums match `BufferGeometry.computeVertexNormals()` bit for
 * bit regardless of edit discovery order, and coalesces pending upload ranges.
 */
export function prepareLayerGeometryUpdater(
  geometry: THREE.BufferGeometry,
  position: THREE.BufferAttribute,
  indices: ArrayLike<number>,
  vertexCount: number,
): {
  readonly commit: (
    changed: readonly number[],
    initial: boolean,
    before?: Float32Array,
  ) => void;
} {
  const triCount: number = (indices.length / 3) | 0;
  const counts: Int32Array = new Int32Array(vertexCount);
  for (let i: number = 0; i < triCount * 3; ++i) ++counts[indices[i]!]!;
  const offsets: Int32Array = new Int32Array(vertexCount + 1);
  for (let v: number = 0; v < vertexCount; ++v)
    offsets[v + 1] = offsets[v]! + counts[v]!;
  const incidentTris: Int32Array = new Int32Array(offsets[vertexCount]!);
  const cursor: Int32Array = offsets.slice(0, vertexCount);
  for (let t: number = 0; t < triCount; ++t) {
    const base: number = t * 3;
    for (let k: number = 0; k < 3; ++k) {
      const v: number = indices[base + k]!;
      incidentTris[cursor[v]!++] = t;
    }
  }
  const bentStamp: Uint32Array = new Uint32Array(vertexCount);
  const triStamp: Uint32Array = new Uint32Array(triCount);
  let stamp: number = 0;

  let positionFullPending: boolean = true;
  let normalFullPending: boolean = true;
  let normalHooked: boolean = false;
  position.onUpload((): void => {
    position.clearUpdateRanges();
    positionFullPending = false;
  });
  function hookNormal(normal: THREE.BufferAttribute): void {
    if (normalHooked) return;
    normalHooked = true;
    normal.setUsage(THREE.DynamicDrawUsage);
    normal.onUpload((): void => {
      normal.clearUpdateRanges();
      normalFullPending = false;
    });
  }
  const existingNormal = geometry.getAttribute("normal");
  if (existingNormal instanceof THREE.BufferAttribute) hookNormal(existingNormal);

  const posArray: Float32Array = position.array as Float32Array;
  const a: THREE.Vector3 = new THREE.Vector3();
  const b: THREE.Vector3 = new THREE.Vector3();
  const c: THREE.Vector3 = new THREE.Vector3();

  // Exact incremental bounding-box and bounding-sphere witness counts so interior
  // partial edits update `geometry.boundingSphere` in O(k) without scanning all V vertices.
  let hasBounds: boolean = false;
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  let minXC: number = 0;
  let maxXC: number = 0;
  let minYC: number = 0;
  let maxYC: number = 0;
  let minZC: number = 0;
  let maxZC: number = 0;
  let centerX: number = 0;
  let centerY: number = 0;
  let centerZ: number = 0;
  let maxRadiusSq: number = 0;
  let maxRadiusCount: number = 0;

  function recomputeBounds(): void {
    if (vertexCount === 0) {
      geometry.boundingBox = null;
      geometry.computeBoundingSphere();
      hasBounds = false;
      return;
    }
    // Single box pass + single fused witness & radius pass (2V total reads, matching
    // Three's computeBoundingSphere work with zero extra walks and bit-exact radius).
    minX = Infinity;
    maxX = -Infinity;
    minY = Infinity;
    maxY = -Infinity;
    minZ = Infinity;
    maxZ = -Infinity;
    for (let v: number = 0; v < vertexCount; ++v) {
      const o: number = v * 3;
      const x: number = posArray[o]!;
      const y: number = posArray[o + 1]!;
      const z: number = posArray[o + 2]!;
      if (
        x > -Infinity && x < Infinity &&
        y > -Infinity && y < Infinity &&
        z > -Infinity && z < Infinity
      ) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      } else {
        geometry.boundingBox = null;
        geometry.computeBoundingSphere();
        hasBounds = false;
        return;
      }
    }
    centerX = (minX + maxX) * 0.5;
    centerY = (minY + maxY) * 0.5;
    centerZ = (minZ + maxZ) * 0.5;
    minXC = 0;
    maxXC = 0;
    minYC = 0;
    maxYC = 0;
    minZC = 0;
    maxZC = 0;
    maxRadiusSq = 0;
    maxRadiusCount = 0;
    for (let v: number = 0; v < vertexCount; ++v) {
      const o: number = v * 3;
      const x: number = posArray[o]!;
      const y: number = posArray[o + 1]!;
      const z: number = posArray[o + 2]!;
      if (x === minX) ++minXC;
      if (x === maxX) ++maxXC;
      if (y === minY) ++minYC;
      if (y === maxY) ++maxYC;
      if (z === minZ) ++minZC;
      if (z === maxZ) ++maxZC;
      const dx: number = centerX - x;
      const dy: number = centerY - y;
      const dz: number = centerZ - z;
      const dSq: number = dx * dx + dy * dy + dz * dz;
      if (dSq > maxRadiusSq) {
        maxRadiusSq = dSq;
        maxRadiusCount = 1;
      } else if (dSq === maxRadiusSq) {
        ++maxRadiusCount;
      }
    }
    geometry.boundingBox = null;
    if (geometry.boundingSphere === null)
      geometry.boundingSphere = new THREE.Sphere();
    geometry.boundingSphere.center.set(centerX, centerY, centerZ);
    geometry.boundingSphere.radius = Math.sqrt(maxRadiusSq);
    hasBounds = true;
  }

  return {
    commit: (
      changed: readonly number[],
      initial: boolean,
      before?: Float32Array,
    ): void => {
      const full: boolean =
        initial ||
        changed.length >= vertexCount ||
        !(geometry.getAttribute("normal") instanceof THREE.BufferAttribute);
      if (full) {
        position.clearUpdateRanges();
        positionFullPending = true;
        position.needsUpdate = true;
        geometry.computeVertexNormals();
        const normal = geometry.getAttribute("normal") as THREE.BufferAttribute;
        hookNormal(normal);
        normal.clearUpdateRanges();
        normalFullPending = true;
        normal.needsUpdate = true;
        recomputeBounds();
        return;
      }

      const normal = geometry.getAttribute("normal") as THREE.BufferAttribute;
      hookNormal(normal);
      const normArray: Float32Array = normal.array as Float32Array;
      stamp = advanceStampEpoch(stamp, bentStamp, triStamp);
      const bent: number[] = [];
      for (let i: number = 0; i < changed.length; ++i) {
        const v: number = changed[i]!;
        const start: number = offsets[v]!;
        const end: number = offsets[v + 1]!;
        for (let e: number = start; e < end; ++e) {
          const t: number = incidentTris[e]!;
          const base: number = t * 3;
          for (let k: number = 0; k < 3; ++k) {
            const corner: number = indices[base + k]!;
            if (bentStamp[corner] !== stamp) {
              bentStamp[corner] = stamp;
              bent.push(corner);
              const out: number = corner * 3;
              normArray[out] = 0;
              normArray[out + 1] = 0;
              normArray[out + 2] = 0;
            }
          }
        }
      }
      const dirtyTris: number[] = [];
      for (let i: number = 0; i < bent.length; ++i) {
        const v: number = bent[i]!;
        const start: number = offsets[v]!;
        const end: number = offsets[v + 1]!;
        for (let e: number = start; e < end; ++e) {
          const t: number = incidentTris[e]!;
          if (triStamp[t] === stamp) continue;
          triStamp[t] = stamp;
          dirtyTris.push(t);
        }
      }
      dirtyTris.sort((x: number, y: number): number => x - y);
      for (let i: number = 0; i < dirtyTris.length; ++i) {
        const base: number = dirtyTris[i]! * 3;
        const ia: number = indices[base]!;
        const ib: number = indices[base + 1]!;
        const ic: number = indices[base + 2]!;
        a.fromArray(posArray, ia * 3);
        b.fromArray(posArray, ib * 3);
        c.fromArray(posArray, ic * 3);
        c.sub(b).cross(a.sub(b));
        if (bentStamp[ia] === stamp) {
          const o: number = ia * 3;
          normArray[o] = normArray[o]! + c.x;
          normArray[o + 1] = normArray[o + 1]! + c.y;
          normArray[o + 2] = normArray[o + 2]! + c.z;
        }
        if (bentStamp[ib] === stamp) {
          const o: number = ib * 3;
          normArray[o] = normArray[o]! + c.x;
          normArray[o + 1] = normArray[o + 1]! + c.y;
          normArray[o + 2] = normArray[o + 2]! + c.z;
        }
        if (bentStamp[ic] === stamp) {
          const o: number = ic * 3;
          normArray[o] = normArray[o]! + c.x;
          normArray[o + 1] = normArray[o + 1]! + c.y;
          normArray[o + 2] = normArray[o + 2]! + c.z;
        }
      }
      for (let i: number = 0; i < bent.length; ++i) {
        const o: number = bent[i]! * 3;
        const nx: number = normArray[o]!;
        const ny: number = normArray[o + 1]!;
        const nz: number = normArray[o + 2]!;
        // Match Three's Vector3.normalize (multiply by 1 / (length || 1)).
        const lenSq: number = nx * nx + ny * ny + nz * nz;
        const len: number =
          lenSq < Infinity
            ? Math.sqrt(lenSq)
            : AutoMovieGeometryMath.hypot(nx, ny, nz);
        if (len > 0) {
          const invLen: number = 1 / len;
          normArray[o] = nx * invLen;
          normArray[o + 1] = ny * invLen;
          normArray[o + 2] = nz * invLen;
        }
      }
      if (!positionFullPending)
        mergeAttributeUpdateRanges(position, vertexRuns(changed));
      position.needsUpdate = true;
      if (!normalFullPending) {
        bent.sort((x: number, y: number): number => x - y);
        mergeAttributeUpdateRanges(normal, vertexRuns(bent));
      }
      normal.needsUpdate = true;
      geometry.boundingBox = null;
      if (
        hasBounds &&
        geometry.boundingSphere !== null &&
        before !== undefined &&
        before.length === changed.length * 3
      ) {
        let boxChanged: boolean = false;
        let nextMinXC: number = minXC;
        let nextMaxXC: number = maxXC;
        let nextMinYC: number = minYC;
        let nextMaxYC: number = maxYC;
        let nextMinZC: number = minZC;
        let nextMaxZC: number = maxZC;
        for (let i: number = 0; i < changed.length; ++i) {
          const o: number = changed[i]! * 3;
          const bo: number = i * 3;
          const ox: number = before[bo]!;
          const oy: number = before[bo + 1]!;
          const oz: number = before[bo + 2]!;
          const nx: number = posArray[o]!;
          const ny: number = posArray[o + 1]!;
          const nz: number = posArray[o + 2]!;
          if (
            nx >= minX && nx <= maxX &&
            ny >= minY && ny <= maxY &&
            nz >= minZ && nz <= maxZ
          ) {
            if (ox === minX && nx > minX) --nextMinXC;
            else if (ox > minX && nx === minX) ++nextMinXC;
            if (ox === maxX && nx < maxX) --nextMaxXC;
            else if (ox < maxX && nx === maxX) ++nextMaxXC;
            if (oy === minY && ny > minY) --nextMinYC;
            else if (oy > minY && ny === minY) ++nextMinYC;
            if (oy === maxY && ny < maxY) --nextMaxYC;
            else if (oy < maxY && ny === maxY) ++nextMaxYC;
            if (oz === minZ && nz > minZ) --nextMinZC;
            else if (oz > minZ && nz === minZ) ++nextMinZC;
            if (oz === maxZ && nz < maxZ) --nextMaxZC;
            else if (oz < maxZ && nz === maxZ) ++nextMaxZC;
          } else {
            boxChanged = true;
            break;
          }
        }
        if (
          !boxChanged &&
          nextMinXC > 0 && nextMaxXC > 0 &&
          nextMinYC > 0 && nextMaxYC > 0 &&
          nextMinZC > 0 && nextMaxZC > 0
        ) {
          let nextRadSq: number = maxRadiusSq;
          let nextRadCount: number = maxRadiusCount;
          for (let i: number = 0; i < changed.length; ++i) {
            const o: number = changed[i]! * 3;
            const bo: number = i * 3;
            const odx: number = before[bo]! - centerX;
            const ody: number = before[bo + 1]! - centerY;
            const odz: number = before[bo + 2]! - centerZ;
            const oldSq: number = odx * odx + ody * ody + odz * odz;
            const ndx: number = posArray[o]! - centerX;
            const ndy: number = posArray[o + 1]! - centerY;
            const ndz: number = posArray[o + 2]! - centerZ;
            const newSq: number = ndx * ndx + ndy * ndy + ndz * ndz;
            if (newSq > nextRadSq) {
              nextRadSq = newSq;
              nextRadCount = 1;
            } else if (newSq === nextRadSq) {
              if (oldSq !== nextRadSq) ++nextRadCount;
            } else if (oldSq === nextRadSq) {
              --nextRadCount;
            }
          }
          if (nextRadCount > 0) {
            minXC = nextMinXC;
            maxXC = nextMaxXC;
            minYC = nextMinYC;
            maxYC = nextMaxYC;
            minZC = nextMinZC;
            maxZC = nextMaxZC;
            maxRadiusSq = nextRadSq;
            maxRadiusCount = nextRadCount;
            geometry.boundingSphere.radius = Math.sqrt(maxRadiusSq);
            return;
          }
        }
      }
      recomputeBounds();
    },
  };
}

function vertexRuns(
  sortedVertices: readonly number[],
): { readonly start: number; readonly count: number }[] {
  const runs: { readonly start: number; readonly count: number }[] = [];
  let runStart: number = -1;
  let runEnd: number = -1;
  for (let i: number = 0; i < sortedVertices.length; ++i) {
    const v: number = sortedVertices[i]!;
    if (runStart === -1) {
      runStart = v;
      runEnd = v;
    } else if (v === runEnd + 1) {
      runEnd = v;
    } else {
      runs.push({ start: runStart * 3, count: (runEnd - runStart + 1) * 3 });
      runStart = v;
      runEnd = v;
    }
  }
  if (runStart !== -1)
    runs.push({ start: runStart * 3, count: (runEnd - runStart + 1) * 3 });
  return runs;
}
