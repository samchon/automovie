import * as THREE from "three";

import { isBatchedMesh } from "../three-kinds/isBatchedMesh";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";

/**
 * A mesh's local box for its current pose, or for all its instances.
 */
export function collisionMeshBox(mesh: THREE.Mesh): THREE.Box3 | null {
  if (
    isSkinnedMesh(mesh) ||
    isInstancedMesh(mesh) ||
    isBatchedMesh(mesh)
  ) {
    mesh.computeBoundingBox();
    return mesh.boundingBox;
  }
  if (mesh.geometry.boundingBox === null) mesh.geometry.computeBoundingBox();
  return mesh.geometry.boundingBox;
}
