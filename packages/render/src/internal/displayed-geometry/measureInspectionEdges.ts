import type { IAutoMovieMark } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderInspectionMeasured } from "../../scene/inspection/IAutoMovieRenderInspectionMeasured";
import { INSPECTION_KINDS } from "../inspection-identity/INSPECTION_KINDS";
import type { IMeasureInspectionEdgesProps } from "./IMeasureInspectionEdgesProps";

const HASH_F64: Float64Array = new Float64Array(1);
const HASH_I32: Int32Array = new Int32Array(HASH_F64.buffer);

/**
 * Make a mesh-anchored mark from unique, nondegenerate triangle edges.
 *
 * Weld corners by stored positions using a numeric bit-exact open-chained hash
 * table (no per-vertex string keys or per-triangle array allocations). Refresh
 * using current posed vertices.
 */
export function measureInspectionEdges(
  props: IMeasureInspectionEdgesProps,
): IAutoMovieRenderInspectionMeasured {
  const mesh: THREE.Mesh = props.mesh;
  const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    mesh.geometry.getAttribute("position");
  const vertexCount: number = position.count;

  // Weld: the first stored vertex at each position stands for every vertex there.
  const corner: Int32Array = new Int32Array(vertexCount);
  let capacity: number = 16;
  while (capacity < vertexCount * 2) capacity <<= 1;
  const mask: number = capacity - 1;
  const buckets: Int32Array = new Int32Array(capacity).fill(-1);
  const next: Int32Array = new Int32Array(vertexCount).fill(-1);
  const ux: Float64Array = new Float64Array(vertexCount);
  const uy: Float64Array = new Float64Array(vertexCount);
  const uz: Float64Array = new Float64Array(vertexCount);

  for (let i: number = 0; i < vertexCount; ++i) {
    const x: number = position.getX(i) || 0;
    const y: number = position.getY(i) || 0;
    const z: number = position.getZ(i) || 0;
    const slot: number = hashPoint(x, y, z) & mask;
    let match: number = -1;
    for (let probe: number = buckets[slot]!; probe !== -1; probe = next[probe]!) {
      if (ux[probe] === x && uy[probe] === y && uz[probe] === z) {
        match = probe;
        break;
      }
    }
    if (match !== -1) {
      corner[i] = match;
    } else {
      ux[i] = x;
      uy[i] = y;
      uz[i] = z;
      next[i] = buckets[slot]!;
      buckets[slot] = i;
      corner[i] = i;
    }
  }

  // Each triangle side once, keyed by its welded ends.
  const index: THREE.BufferAttribute | null = mesh.geometry.getIndex();
  const count: number = index === null ? vertexCount : index.count;
  const seen: Set<number> = new Set<number>();
  const ends: number[] = [];
  function addEdge(a: number, b: number): void {
    if (a === b) return;
    const lo: number = a < b ? a : b;
    const hi: number = a < b ? b : a;
    const key: number = lo * vertexCount + hi;
    if (seen.has(key)) return;
    seen.add(key);
    ends.push(a, b);
  }
  for (let k: number = 0; k + 2 < count; k += 3) {
    const x: number = corner[index === null ? k : index.getX(k)]!;
    const y: number = corner[index === null ? k + 1 : index.getX(k + 1)]!;
    const z: number = corner[index === null ? k + 2 : index.getX(k + 2)]!;
    addEdge(x, y);
    addEdge(y, z);
    addEdge(z, x);
  }

  // Reuse the weld table to record each corner's first end. A negative
  // entry refers back to that point in the current refresh.
  corner.fill(-1);
  for (let k: number = 0; k < ends.length; ++k) {
    const vertex: number = ends[k]!;
    const first: number = corner[vertex]!;
    if (first < 0) corner[vertex] = k;
    else ends[k] = -first - 1;
  }
  const points: number[] = new Array<number>(ends.length * 3).fill(0);
  const marks: IAutoMovieMark[] = [];
  if (ends.length !== 0)
    marks.push({
      path: props.path === "" ? "edge" : `${props.path}/edge`,
      kind: "edge",
      label: INSPECTION_KINDS.edge!.label,
      color: INSPECTION_KINDS.edge!.color,
      shape: { type: "segments", points },
      flagged: false,
      anchor: props.path,
    });
  const posed: THREE.Vector3 = new THREE.Vector3();
  function refresh(): void {
    for (let k: number = 0; k < ends.length; ++k) {
      const end: number = ends[k]!;
      if (end < 0) posed.fromArray(points, (-end - 1) * 3);
      else mesh.getVertexPosition(end, posed);
      const base: number = k * 3;
      points[base] = posed.x;
      points[base + 1] = posed.y;
      points[base + 2] = posed.z;
    }
  }
  refresh();
  return { anchor: mesh, marks, refresh };
}

function hashPoint(x: number, y: number, z: number): number {
  HASH_F64[0] = x;
  let h: number = Math.imul(HASH_I32[0]!, 374761393) ^ Math.imul(HASH_I32[1]!, 668265263);
  HASH_F64[0] = y;
  h = Math.imul(h ^ HASH_I32[0]!, 2246822519) ^ Math.imul(HASH_I32[1]!, 3266489917);
  HASH_F64[0] = z;
  h = Math.imul(h ^ HASH_I32[0]!, 374761393) ^ Math.imul(HASH_I32[1]!, 668265263);
  return h ^ (h >>> 15);
}
