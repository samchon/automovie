import type { Mesh, Object3D } from "three";

import { isMesh } from "../three-kinds/isMesh";

/** List the meshes at and below an object, each before those beneath it. */
export function collectSceneMeshes(root: Object3D): Mesh[] {
  const meshes: Mesh[] = [];
  root.traverse((object: Object3D): void => {
    if (isMesh(object)) meshes.push(object);
  });
  return meshes;
}
