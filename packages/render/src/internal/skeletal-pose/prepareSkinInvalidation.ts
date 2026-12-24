import type * as THREE from "three";

import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import { PosedSkinnedMesh } from "./PosedSkinnedMesh";

/**
 * List the skinned meshes under an object once, and return what invalidates
 * their deformation and bounds after each change.
 *
 * Bounds of foreign Three.js skins are cleared for recomputation on their
 * next read. A mesh that is added later needs another listing.
 */
export function prepareSkinInvalidation(root: THREE.Object3D): () => void {
  const posed: PosedSkinnedMesh[] = [];
  const foreign: THREE.SkinnedMesh[] = [];
  root.traverse((object: THREE.Object3D): void => {
    if (isAutoMovieSkinnedMesh(object)) posed.push(object);
    else if (isSkinnedMesh(object)) foreign.push(object);
  });
  return (): void => {
    for (const mesh of posed) mesh.invalidatePose();
    for (const mesh of foreign) PosedSkinnedMesh.clearBounds(mesh);
  };
}
