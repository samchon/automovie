import * as THREE from "three";

import type { ICameraOcclusionDrawRange } from "./ICameraOcclusionDrawRange";
import { projectRange } from "./projectRange";

/**
 * The part of the view the meshes of a subject can reach, by the spheres that
 * three leaves out what is not in view with.
 *
 * A mesh that is never left out, or whose sphere is infinite or reaches behind the
 * camera, may be anywhere, so the range is then the whole view.
 */
export function readSubjectRange(
  meshes: Iterable<THREE.Mesh>,
  camera: THREE.Camera,
): ICameraOcclusionDrawRange {
  const range: ICameraOcclusionDrawRange = {
    min: new THREE.Vector3(Infinity, Infinity, Infinity),
    max: new THREE.Vector3(-Infinity, -Infinity, -Infinity),
  };
  const projection: THREE.Matrix4 = new THREE.Matrix4().multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse,
  );
  const sphere: THREE.Sphere = new THREE.Sphere();
  const box: THREE.Box3 = new THREE.Box3();
  for (const mesh of meshes) {
    const bounded: { boundingSphere: THREE.Sphere | null; computeBoundingSphere: () => void } =
      "boundingSphere" in mesh
        ? (mesh as THREE.Mesh & { boundingSphere: THREE.Sphere | null; computeBoundingSphere: () => void })
        : mesh.geometry;
    if (mesh.frustumCulled && bounded.boundingSphere === null)
      bounded.computeBoundingSphere();
    const reach: ICameraOcclusionDrawRange | undefined =
      mesh.frustumCulled && bounded.boundingSphere !== null && bounded.boundingSphere.radius < Infinity
        ? projectRange(
            sphere.copy(bounded.boundingSphere).applyMatrix4(mesh.matrixWorld).getBoundingBox(
              box,
            ),
            projection,
          )
        : undefined;
    range.min.min(reach?.min ?? new THREE.Vector3(-1, -1, -1));
    range.max.max(reach?.max ?? new THREE.Vector3(1, 1, 1));
  }
  return range;
}
