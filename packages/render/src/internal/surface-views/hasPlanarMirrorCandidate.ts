import type { IAutoMovieMaterial } from "@automovie/interface";
import * as THREE from "three";

/**
 * Fast predicate checking whether any mesh in `scene` declares planar
 * reflection metadata (`userData.automovieReflection` on mesh or material).
 */
export function hasPlanarMirrorCandidate(scene: THREE.Object3D): boolean {
  let found: boolean = false;
  scene.traverse((object: THREE.Object3D): void => {
    if (found || !(object instanceof THREE.Mesh)) return;
    const mat = Array.isArray(object.material)
      ? object.material[0]
      : object.material;
    const fromMat = mat?.userData?.automovieReflection as
      | IAutoMovieMaterial.IReflection
      | undefined;
    if (fromMat !== undefined || object.userData.automovieReflection !== undefined) {
      found = true;
    }
  });
  return found;
}
