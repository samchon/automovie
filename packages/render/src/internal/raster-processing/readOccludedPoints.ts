import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import { isObjectVisibleInHierarchy } from "../displayed-geometry/isObjectVisibleInHierarchy";

/**
 * Which world points something hides from a camera: a visible mesh of the
 * scene, the signer's own body included, crosses the sight line from the
 * camera to the point before the point itself. A hit within `tolerance` of
 * the point is the point's own surface, such as the skin of the hand whose
 * pad is the point, and does not hide it. Skinned meshes are hit as they are
 * displayed. Read framing separately with `readFramedPoints`.
 * Parameter scene: The scene with updated world matrices and posed bodies.
 * Parameter camera: The delivery camera, with updated matrices.
 * Parameter points: The world points.
 * Parameter tolerance: Depth around each point that counts as its own
 * surface, metres.
 * Returns: One flag per point, in order: true when it is hidden.
 */
export function readOccludedPoints(
  scene: THREE.Object3D,
  camera: THREE.Camera,
  points: readonly IAutoMovieVector3[],
  tolerance: number,
): boolean[] {
  const eye: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(
    camera.matrixWorld,
  );
  const raycaster: THREE.Raycaster = new THREE.Raycaster();
  return points.map((point: IAutoMovieVector3): boolean => {
    const target: THREE.Vector3 = new THREE.Vector3(point.x, point.y, point.z);
    const distance: number = eye.distanceTo(target);
    if (distance <= tolerance) return false;
    raycaster.set(eye, target.clone().sub(eye).normalize());
    raycaster.near = 0;
    raycaster.far = distance - tolerance;
    return raycaster
      .intersectObject(scene, true)
      .some((hit: THREE.Intersection): boolean => isObjectVisibleInHierarchy(hit.object));
  });
}
