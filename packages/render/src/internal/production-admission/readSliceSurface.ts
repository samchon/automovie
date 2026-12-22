import type { IAutoMovieGarmentSlice } from "@automovie/interface";
import * as THREE from "three";

import { isObjectVisibleInHierarchy } from "../displayed-geometry/isObjectVisibleInHierarchy";

/**
 * Join the drawn ones of some meshes into one world surface, with their morphs
 * and skinning. The scene's world matrices must be current.
 */
export function readSliceSurface(
  meshes: readonly THREE.Mesh[],
): Omit<IAutoMovieGarmentSlice.ISurface, "layer"> {
  const positions: number[] = [];
  const indices: number[] = [];
  const point: THREE.Vector3 = new THREE.Vector3();
  for (const mesh of meshes) {
    const { geometry } = mesh;
    if (!geometry.hasAttribute("position") || !isObjectVisibleInHierarchy(mesh)) continue;
    const base: number = positions.length / 3;
    const count: number = geometry.getAttribute("position").count;
    for (let i: number = 0; i < count; ++i) {
      mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
      positions.push(point.x, point.y, point.z);
    }
    const index: THREE.BufferAttribute | null = geometry.getIndex();
    const { start, count: drawn } = geometry.drawRange;
    const end: number = Math.min(index?.count ?? count, start + drawn);
    for (let k: number = start; k < end; ++k)
      indices.push(base + (index === null ? k : index.getX(k)));
  }
  return { positions, indices };
}
