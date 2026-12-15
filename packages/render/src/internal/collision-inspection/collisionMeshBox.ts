import * as THREE from "three";

import { hasGeometryMorphTargets } from "../scene-assembly/hasGeometryMorphTargets";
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
  // Sparse targets live outside BufferGeometry.morphAttributes. Their posed
  // vertices can move entirely outside the rest box.
  if (hasGeometryMorphTargets(mesh.geometry)) {
    const box: THREE.Box3 = new THREE.Box3();
    const point: THREE.Vector3 = new THREE.Vector3();
    const count: number = mesh.geometry.getAttribute("position").count;
    for (let i: number = 0; i < count; ++i)
      box.expandByPoint(mesh.getVertexPosition(i, point));
    return box;
  }
  if (mesh.geometry.boundingBox === null) mesh.geometry.computeBoundingBox();
  return mesh.geometry.boundingBox;
}
