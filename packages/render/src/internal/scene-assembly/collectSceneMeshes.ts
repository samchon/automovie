import type { Mesh, Object3D } from "three";

import { isMesh } from "../three-kinds/isMesh";

/** Preserve Three?s depth-first mesh order, including the root when it is a mesh. */
export function collectSceneMeshes(root: Object3D): Mesh[] {
  const meshes: Mesh[] = [];
  root.traverse((object: Object3D): void => {
    if (isMesh(object)) meshes.push(object);
  });
  return meshes;
}
