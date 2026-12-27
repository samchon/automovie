import * as THREE from "three";

import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";

/** Tell the meshes that three.js draws for a camera from those that it leaves out as out of view. */
export function findSeen(camera: THREE.Camera): (mesh: THREE.Mesh) => boolean {
  updateWorldPlacement(camera);
  const frustum: THREE.Frustum = new THREE.Frustum().setFromProjectionMatrix(
    new THREE.Matrix4().multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    ),
    camera.coordinateSystem,
    camera.reversedDepth,
  );
  return (mesh: THREE.Mesh): boolean => {
    if (!mesh.frustumCulled) return true;
    updateWorldPlacement(mesh);
    return frustum.intersectsObject(mesh);
  };
}
