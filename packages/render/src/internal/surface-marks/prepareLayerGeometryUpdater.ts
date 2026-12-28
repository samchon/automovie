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
  readonly commit: (changed: readonly number[], initial: boolean) => void;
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

  return {
    commit: (changed: readonly number[], initial: boolean): void => {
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
        geometry.boundingBox = null;
        geometry.computeBoundingSphere();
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
      geometry.computeBoundingSphere();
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
